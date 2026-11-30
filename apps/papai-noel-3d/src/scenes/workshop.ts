import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'

type SceneState = 'idle' | 'greeting' | 'listening' | 'thinking' | 'talking' | 'happy' | 'surprised' | 'nod' | 'farewell'

const mat = (color: string, roughness = 0.7) => new THREE.MeshStandardMaterial({ color, roughness })
const box = (size: [number, number, number], material: THREE.Material) => new THREE.Mesh(new THREE.BoxGeometry(...size), material)
const sphere = (radius: number, material: THREE.Material, scale: [number, number, number] = [1, 1, 1]) => {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 24, 18), material)
  mesh.scale.set(...scale)
  return mesh
}

export class WorkshopScene {
  readonly scene = new THREE.Scene()
  readonly camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100)
  readonly renderer: THREE.WebGLRenderer
  readonly santa = new THREE.Group()
  readonly mouth = new THREE.Mesh(new THREE.SphereGeometry(0.08, 16, 12), mat('#4c1520'))
  readonly eyes: THREE.Mesh[] = []
  readonly movingParts: THREE.Object3D[] = []
  private state: SceneState = 'idle'
  private lowEffects = false
  private time = 0
  private mouthAmplitude = 0
  private fireLight!: THREE.PointLight
  private head!: THREE.Group
  private phone!: THREE.Group
  private realisticSanta: THREE.Group | null = null
  private modelMixer: THREE.AnimationMixer | null = null
  private modelHead: THREE.Object3D | null = null
  private modelMorphs: Array<{ mesh: THREE.Mesh; index: number }> = []

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' })
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.6))
    this.renderer.shadowMap.enabled = true
    this.renderer.outputColorSpace = THREE.SRGBColorSpace
    this.scene.background = new THREE.Color('#071d25')
    this.camera.position.set(0.08, 3.18, 6.25)
    this.camera.lookAt(0, 3.02, 0)
    this.setupLights()
    this.setupRoom()
    this.setupSanta()
    void this.loadRealisticSanta()
  }

  private async loadRealisticSanta() {
    try {
      const gltf = await new GLTFLoader().loadAsync('/models/santa-claus-rigged.glb')
      const model = gltf.scene
      model.scale.setScalar(2.06)
      model.position.set(0, -0.02, 0.22)
      model.traverse((object) => {
        object.castShadow = true
        object.receiveShadow = true
        if (!(object instanceof THREE.Mesh)) return
        const dictionary = object.morphTargetDictionary
        if (!dictionary || !object.morphTargetInfluences) return
        Object.entries(dictionary).forEach(([name, index]) => {
          if (/mouth|jaw|viseme|talk/i.test(name)) this.modelMorphs.push({ mesh: object, index })
        })
      })
      this.modelHead = model.getObjectByName('Head') || model.getObjectByName('head') || model.getObjectByName('Neck') || model
      this.realisticSanta = model
      this.santa.children.forEach((child) => { child.visible = false })
      this.phone.visible = true
      this.santa.add(model)
      this.modelMixer = gltf.animations.length ? new THREE.AnimationMixer(model) : null
    } catch {
      // O fallback procedural continua visível se o download do GLB falhar.
    }
  }

  private setupLights() {
    this.scene.add(new THREE.HemisphereLight('#e8f7ff', '#311b18', 2.1))
    const moon = new THREE.DirectionalLight('#9dc6e6', 1.8)
    moon.position.set(-5, 7, 4)
    moon.castShadow = true
    this.scene.add(moon)
    this.fireLight = new THREE.PointLight('#ff9a42', 4.5, 8)
    this.fireLight.position.set(-3.3, 1.6, 1.1)
    this.scene.add(this.fireLight)
  }

  private setupRoom() {
    const floor = box([11, 0.25, 8], mat('#4b2c2a'))
    floor.position.y = -0.12
    floor.receiveShadow = true
    this.scene.add(floor)
    const back = box([11, 7, 0.2], mat('#174044'))
    back.position.set(0, 3, -2.5)
    this.scene.add(back)
    const rug = new THREE.Mesh(new THREE.CircleGeometry(3.7, 64), mat('#8d2b36'))
    rug.rotation.x = -Math.PI / 2
    rug.position.set(0, 0.02, 0.9)
    rug.scale.set(1.35, 0.7, 1)
    this.scene.add(rug)

    const windowFrame = new THREE.Group()
    const glass = box([3.3, 2.25, 0.12], mat('#12323e', 0.35))
    glass.position.set(3.15, 3.7, -2.35)
    windowFrame.add(glass)
    const frameMat = mat('#8b4e38')
    ;[[3.15, 4.8, 0], [3.15, 2.6, 0], [1.52, 3.7, 0], [4.78, 3.7, 0], [3.15, 3.7, 0]].forEach(([x, y]) => {
      const beam = box([x === 3.15 ? 3.55 : 0.14, y === 3.7 ? 2.35 : 0.14, 0.16], frameMat)
      beam.position.set(x, y, -2.2)
      windowFrame.add(beam)
    })
    this.scene.add(windowFrame)
    for (let i = 0; i < 22; i++) {
      const flake = sphere(0.035 + Math.random() * 0.04, mat('#f7fbff'))
      flake.position.set(1.75 + Math.random() * 2.8, 2.75 + Math.random() * 2, -2.05)
      this.scene.add(flake)
      this.movingParts.push(flake)
    }

    const hearth = box([1.9, 1.6, 0.65], mat('#704133'))
    hearth.position.set(-3.25, 0.7, -1.55)
    this.scene.add(hearth)
    const fire = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.05, 10), mat('#f46632'))
    fire.position.set(-3.25, 1.5, -1.18)
    this.scene.add(fire)
    const fireInner = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.65, 10), mat('#ffd66b'))
    fireInner.position.set(-3.25, 1.45, -1.05)
    this.scene.add(fireInner)

    const tree = new THREE.Group()
    const trunk = box([0.28, 1.1, 0.28], mat('#65402d'))
    trunk.position.y = 0.65
    tree.add(trunk)
    ;[[1.0, 1.7], [0.78, 2.25], [0.52, 2.75]].forEach(([radius, y]) => {
      const layer = new THREE.Mesh(new THREE.ConeGeometry(radius, 1.5, 24), mat('#1f6b55'))
      layer.position.y = y
      tree.add(layer)
    })
    for (let i = 0; i < 9; i++) {
      const bulb = sphere(0.08, mat(i % 2 ? '#ffc85a' : '#e75e52'))
      bulb.position.set((Math.random() - 0.5) * 1.5, 1.2 + Math.random() * 1.8, 0.15 + Math.random() * 0.55)
      tree.add(bulb)
    }
    tree.position.set(3.4, 0, -0.7)
    this.scene.add(tree)

    for (let i = 0; i < 5; i++) {
      const gift = new THREE.Group()
      const body = box([0.8 + (i % 2) * 0.3, 0.55 + (i % 3) * 0.15, 0.7], mat(i % 2 ? '#b54250' : '#1c6862'))
      gift.add(body)
      const ribbon = box([0.12, 0.64, 0.74], mat('#ffc85a'))
      gift.add(ribbon)
      gift.position.set(-0.3 + (i % 2) * 0.8, 0.3 + Math.floor(i / 2) * 0.5, 2.55)
      gift.rotation.y = (i - 2) * 0.15
      this.scene.add(gift)
    }

    const garland = new THREE.Group()
    for (let i = 0; i < 11; i++) {
      const bulb = sphere(0.075, mat(i % 3 === 0 ? '#ffc85a' : '#d95a57'))
      bulb.position.set(-4.7 + i * 0.9, 5.75 - Math.sin(i * 0.8) * 0.35, -2.15)
      garland.add(bulb)
    }
    this.scene.add(garland)
  }

  private setupSanta() {
    const skin = mat('#efb38d')
    const red = mat('#c73543')
    const white = mat('#f7eee2')
    const dark = mat('#261d27')
    const gold = mat('#ffc85a')
    const glass = mat('#8ed7e0', 0.18)
    const torso = sphere(1.0, red, [0.85, 1.2, 0.6])
    torso.position.y = 1.42
    this.santa.add(torso)
    const belt = box([1.35, 0.18, 0.82], dark)
    belt.position.set(0, 1.42, 0)
    this.santa.add(belt)
    const buckle = box([0.25, 0.25, 0.05], gold)
    buckle.position.set(0, 1.42, 0.45)
    this.santa.add(buckle)

    const head = new THREE.Group()
    this.head = head
    const face = sphere(0.67, skin, [1, 1.1, 0.88])
    face.position.y = 2.75
    head.add(face)
    const beard = sphere(0.68, white, [1.0, 0.82, 0.72])
    beard.position.set(0, 2.43, 0.2)
    head.add(beard)
    this.mouth.position.set(0, 2.45, 0.79)
    this.mouth.scale.set(0.6, 0.32, 0.15)
    head.add(this.mouth)
    for (const x of [-0.24, 0.24]) {
      const eye = sphere(0.075, dark)
      eye.position.set(x, 2.85, 0.66)
      head.add(eye)
      this.eyes.push(eye)
      const catchlight = sphere(0.018, white)
      catchlight.position.set(x - 0.025, 2.88, 0.725)
      head.add(catchlight)
    }
    for (const x of [-0.24, 0.24]) {
      const brow = box([0.18, 0.035, 0.035], dark)
      brow.position.set(x, 3.02, 0.67)
      brow.rotation.z = x < 0 ? 0.08 : -0.08
      head.add(brow)
    }
    const cheekL = sphere(0.13, mat('#e8987d', 0.9), [1.3, 0.65, 0.35])
    cheekL.position.set(-0.4, 2.63, 0.66)
    const cheekR = cheekL.clone()
    cheekR.position.x = 0.4
    head.add(cheekL, cheekR)
    const nose = sphere(0.1, mat('#d8785d'), [1, 0.8, 1.4])
    nose.position.set(0, 2.7, 0.73)
    head.add(nose)
    const hat = new THREE.Mesh(new THREE.ConeGeometry(0.72, 1.1, 24), red)
    hat.position.set(0, 3.58, 0)
    hat.rotation.z = -0.15
    head.add(hat)
    const pom = sphere(0.18, white)
    pom.position.set(-0.12, 4.12, 0)
    head.add(pom)
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.74, 0.74, 0.18, 24), white)
    brim.position.set(0, 3.18, 0)
    head.add(brim)
    this.santa.add(head)
    this.movingParts.push(head)

    for (const side of [-1, 1]) {
      const arm = new THREE.Group()
      const sleeve = sphere(0.35, red, [0.75, 1.5, 0.75])
      sleeve.position.set(side === 1 ? 0.86 : -0.92, side === 1 ? 1.72 : 1.7, side === 1 ? 0.22 : 0)
      sleeve.rotation.z = side === 1 ? -0.52 : 0.18
      arm.add(sleeve)
      const mitten = sphere(0.22, white)
      mitten.position.set(side === 1 ? 1.22 : -1.02, side === 1 ? 1.08 : 0.88, side === 1 ? 0.78 : 0.08)
      arm.add(mitten)
      this.santa.add(arm)
      this.movingParts.push(arm)
    }
    const phone = new THREE.Group()
    const phoneBody = box([0.72, 1.2, 0.12], dark)
    const phoneScreen = box([0.58, 0.9, 0.025], glass)
    phoneScreen.position.z = 0.075
    const cameraLens = sphere(0.055, dark, [1, 1, 0.25])
    cameraLens.position.set(0, 0.48, 0.1)
    phone.add(phoneBody, phoneScreen, cameraLens)
    phone.position.set(1.34, 1.26, 1.08)
    phone.rotation.z = -0.12
    this.phone = phone
    this.santa.add(phone)
    const boots = mat('#382733')
    for (const side of [-1, 1]) {
      const leg = sphere(0.42, red, [0.6, 1.2, 0.6])
      leg.position.set(side * 0.38, 0.35, 0)
      this.santa.add(leg)
      const boot = sphere(0.36, boots, [0.9, 0.6, 1.35])
      boot.position.set(side * 0.42, -0.32, 0.18)
      this.santa.add(boot)
    }
    this.santa.position.set(-0.05, 0.02, 0.18)
    this.santa.scale.setScalar(1.38)
    this.scene.add(this.santa)
  }

  resize(width: number, height: number) {
    this.camera.aspect = width / height
    this.camera.updateProjectionMatrix()
    this.renderer.setSize(width, height, false)
  }

  setState(state: SceneState) { this.state = state }
  setMouthAmplitude(value: number) { this.mouthAmplitude = Math.max(0, Math.min(1, value)) }
  setLowEffects(low: boolean) {
    this.lowEffects = low
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, low ? 1 : 1.6))
    this.renderer.shadowMap.enabled = !low
  }

  render(delta: number) {
    this.time += delta
    this.modelMixer?.update(delta)
    const breath = Math.sin(this.time * 2.2) * 0.018
    this.santa.position.y = 0.02 + breath * 0.65
    this.santa.rotation.y = Math.sin(this.time * 0.45) * 0.022
    this.head.rotation.y = Math.sin(this.time * 0.62) * 0.035
    this.head.rotation.x = Math.sin(this.time * 0.48) * 0.012
    this.phone.rotation.z = -0.12 + Math.sin(this.time * 0.7) * 0.018
    if (this.realisticSanta) {
      this.realisticSanta.position.y = -0.02 + breath * 0.45
      this.realisticSanta.rotation.y = Math.sin(this.time * 0.38) * 0.018
      this.modelHead?.rotation.set(Math.sin(this.time * 0.52) * 0.012, Math.sin(this.time * 0.62) * 0.035, 0)
      const speechMotion = this.mouthAmplitude > 0 ? this.mouthAmplitude : Math.abs(Math.sin(this.time * 13)) * 0.22
      this.modelMorphs.forEach(({ mesh, index }) => { if (mesh.morphTargetInfluences) mesh.morphTargetInfluences[index] = this.state === 'talking' ? speechMotion : 0 })
    }
    this.camera.position.x = 0.08 + Math.sin(this.time * 0.34) * 0.025
    this.camera.position.y = 3.18 + Math.sin(this.time * 0.52) * 0.018
    this.camera.lookAt(0, 3.02, 0)
    const isTalking = this.state === 'talking'
    const speechMotion = this.mouthAmplitude > 0 ? this.mouthAmplitude : Math.abs(Math.sin(this.time * 13)) * 0.45
    this.mouth.scale.y = isTalking ? 0.28 + speechMotion * 0.65 : 0.24
    this.mouth.scale.x = isTalking ? 0.6 + speechMotion * 0.35 : 0.55
    this.movingParts.forEach((part, index) => {
      if (part.parent === this.santa) part.rotation.z = Math.sin(this.time * 1.2 + index) * (this.state === 'listening' ? 0.045 : 0.02)
    })
    if (this.state === 'greeting' || this.state === 'farewell') {
      const wavingArm = this.santa.children[5]
      if (wavingArm) wavingArm.rotation.z = Math.sin(this.time * 5) * 0.25
    }
    if (this.state === 'thinking') this.santa.rotation.y = -0.12 + Math.sin(this.time) * 0.02
    if (this.state === 'surprised') this.santa.scale.setScalar(1.15 + Math.sin(this.time * 5) * 0.025)
    else this.santa.scale.setScalar(1.38)
    this.fireLight.intensity = 4 + Math.sin(this.time * 4) * 0.65
    if (!this.lowEffects) this.movingParts.filter((part) => part.parent === this.scene).forEach((flake, i) => { flake.position.y -= delta * (0.12 + i % 3 * 0.05); if (flake.position.y < 2.7) flake.position.y = 4.7 })
    this.renderer.render(this.scene, this.camera)
  }
}
