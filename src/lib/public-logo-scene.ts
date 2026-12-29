import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

export function mountPublicLogoScene(host: HTMLDivElement) {
  let renderer: THREE.WebGLRenderer | null = null
  let camera: THREE.PerspectiveCamera | null = null
  let scene: THREE.Scene | null = null
  let modelPivot: THREE.Group | null = null
  let spinPivot: THREE.Group | null = null
  let loadedLogo: THREE.Object3D | null = null
  let logoMaterial: THREE.MeshPhysicalMaterial | null = null
  let modelLargestDimension = 0
  let resizeObserver: ResizeObserver | null = null
  let intersectionObserver: IntersectionObserver | null = null
  let interactionBoundary: HTMLElement | null = null
  let reducedMotionQuery: MediaQueryList | null = null
  let isVisible = true
  let isDestroyed = false
  let idleRotation = -0.25

  let lastFrame: number | undefined
  const targetTilt = new THREE.Vector2()
  const currentTilt = new THREE.Vector2()
  const rotationAxis = new THREE.Vector3(-0.25, 1, 0).normalize()
  const localSpinAxis = new THREE.Vector3(0, 1, 0)
  const pointerQuaternion = new THREE.Quaternion()
  const pointerEuler = new THREE.Euler(0, 0, 0, 'YXZ')

  function disposeMaterial(material: THREE.Material) {
    for (const value of Object.values(material)) {
      if (value instanceof THREE.Texture) {
        value.dispose()
      }
    }

    material.dispose()
  }

  function disposeObject(root: THREE.Object3D) {
    const geometries = new Set<THREE.BufferGeometry>()
    const materials = new Set<THREE.Material>()

    root.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return

      geometries.add(object.geometry)
      const meshMaterials = Array.isArray(object.material)
        ? object.material
        : [object.material]
      meshMaterials.forEach((material) => materials.add(material))
    })

    geometries.forEach((geometry) => geometry.dispose())
    materials.forEach(disposeMaterial)
  }

  function renderScene() {
    if (!renderer || !scene || !camera) return
    renderer.render(scene, camera)
  }

  function animate(time: number) {
    if (!spinPivot || reducedMotionQuery?.matches) {
      renderScene()
      return
    }

    const delta = lastFrame === undefined ? 0 : Math.min((time - lastFrame) / 1000, 0.05)
    lastFrame = time
    const damping = 1 - Math.exp(-7 * delta)

    idleRotation += delta * 0.18
    currentTilt.lerp(targetTilt, damping)

    pointerEuler.set(currentTilt.x, currentTilt.y, -currentTilt.y * 0.08)
    pointerQuaternion.setFromEuler(pointerEuler)

    spinPivot.rotation.y = idleRotation
    loadedLogo?.quaternion.copy(pointerQuaternion)

    renderScene()
  }

  function updateAnimationLoop() {
    if (!renderer) return

    const shouldAnimate = isVisible && !reducedMotionQuery?.matches && !isDestroyed
    renderer.setAnimationLoop(shouldAnimate ? animate : null)

    if (shouldAnimate) {
      lastFrame = undefined
    } else {
      renderScene()
    }
  }

  function resizeRenderer() {
    if (!renderer || !camera) return

    const { width, height } = host.getBoundingClientRect()
    if (width === 0 || height === 0) return

    if (modelPivot && loadedLogo && modelLargestDimension > 0) {
      const isCompact = width < 420
      modelPivot.position.y = isCompact ? 1.25 : 1.15
      loadedLogo.scale.setScalar(
        (isCompact ? 1.3 : 1.75) / modelLargestDimension,
      )
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setSize(Math.floor(width), Math.floor(height), false)
    camera.aspect = width / height
    camera.updateProjectionMatrix()
    renderScene()
  }

  function handlePointerMove(event: PointerEvent) {
    if (
      event.pointerType === 'touch'
      || reducedMotionQuery?.matches
      || !interactionBoundary
    ) return

    const bounds = interactionBoundary.getBoundingClientRect()
    const normalizedX = THREE.MathUtils.clamp(
      ((event.clientX - bounds.left) / bounds.width) * 2 - 1,
      -1,
      1,
    )
    const normalizedY = THREE.MathUtils.clamp(
      ((event.clientY - bounds.top) / bounds.height) * 2 - 1,
      -1,
      1,
    )

    targetTilt.set(-normalizedY * 0.14, normalizedX * 0.22)
  }

  function handlePointerLeave() {
    targetTilt.set(0, 0)
  }

  function handleMotionPreferenceChange() {
    targetTilt.set(0, 0)
    currentTilt.set(0, 0)

    if (spinPivot && reducedMotionQuery?.matches) {
      spinPivot.rotation.y = idleRotation
      loadedLogo?.quaternion.identity()
    }

    updateAnimationLoop()
  }

  try {
    renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
    })
  } catch {
    return
  }

  renderer.setClearColor(0x000000, 0)
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.2
  renderer.domElement.setAttribute('aria-hidden', 'true')
  renderer.domElement.style.pointerEvents = 'none'
  host.appendChild(renderer.domElement)

  scene = new THREE.Scene()

  camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100)
  camera.position.set(0, 2.3, 6)
  camera.lookAt(0, 0.35, 0)

  // Match the lighting and chrome finish of the Nuxt logo.
  scene.add(new THREE.HemisphereLight(0xe0f2fe, 0x09090b, 1.8))

  const keyLight = new THREE.DirectionalLight(0xffffff, 4.0)
  keyLight.position.set(3, 5, 5)
  scene.add(keyLight)

  const fillLight = new THREE.DirectionalLight(0x93c5fd, 2.2)
  fillLight.position.set(-4, 1, 3)
  scene.add(fillLight)

  const primaryBlueRim = new THREE.DirectionalLight(0x2563eb, 4.5)
  primaryBlueRim.position.set(-5, -2, 3)
  scene.add(primaryBlueRim)

  const skyBlueRim = new THREE.DirectionalLight(0x38bdf8, 3.5)
  skyBlueRim.position.set(4, -3, 2)
  scene.add(skyBlueRim)

  modelPivot = new THREE.Group()
  modelPivot.position.y = 1.15
  modelPivot.quaternion.setFromUnitVectors(localSpinAxis, rotationAxis)
  scene.add(modelPivot)

  spinPivot = new THREE.Group()
  modelPivot.add(spinPivot)

  logoMaterial = new THREE.MeshPhysicalMaterial({
    color: 0x111111,
    metalness: 0.82,
    roughness: 0.08,
    iridescence: 0.85,
    iridescenceIOR: 1.6,
    iridescenceThicknessRange: [200, 500],
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    reflectivity: 1.0,
    specularColor: new THREE.Color(0x93c5fd),
  })

  new GLTFLoader().load(
    '/portfolio/logo-3d.glb',
    (gltf) => {
      if (isDestroyed || !spinPivot || !logoMaterial) {
        disposeObject(gltf.scene)
        return
      }

      const logo = gltf.scene.getObjectByName('logo') ?? gltf.scene
      logo.removeFromParent()
      const replacedMaterials = new Set<THREE.Material>()

      logo.traverse((object) => {
        if (!(object instanceof THREE.Mesh)) return
        const currentMaterials = Array.isArray(object.material)
          ? object.material
          : [object.material]
        currentMaterials.forEach((material) => replacedMaterials.add(material))
        object.material = logoMaterial as THREE.MeshPhysicalMaterial
      })
      replacedMaterials.forEach(disposeMaterial)

      const fittedLogo = new THREE.Group()
      fittedLogo.add(logo)

      const bounds = new THREE.Box3().setFromObject(logo)
      const center = bounds.getCenter(new THREE.Vector3())
      const size = bounds.getSize(new THREE.Vector3())
      const largestDimension = Math.max(size.x, size.y, size.z)

      logo.position.sub(center)
      modelLargestDimension = largestDimension
      loadedLogo = fittedLogo
      spinPivot.add(fittedLogo)
      resizeRenderer()
      host.dataset.modelReady = 'true'
    },
    undefined,
    () => undefined,
  )

  interactionBoundary = host.parentElement ?? host
  interactionBoundary.addEventListener('pointermove', handlePointerMove)
  interactionBoundary.addEventListener('pointerleave', handlePointerLeave)

  reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
  reducedMotionQuery.addEventListener('change', handleMotionPreferenceChange)

  resizeObserver = new ResizeObserver(resizeRenderer)
  resizeObserver.observe(host)

  intersectionObserver = new IntersectionObserver(
    ([entry]) => {
      isVisible = entry?.isIntersecting ?? true
      updateAnimationLoop()
    },
    { threshold: 0.01 },
  )
  intersectionObserver.observe(host)

  resizeRenderer()
  handleMotionPreferenceChange()

  return () => {
    delete host.dataset.modelReady
    isDestroyed = true
    interactionBoundary?.removeEventListener('pointermove', handlePointerMove)
    interactionBoundary?.removeEventListener('pointerleave', handlePointerLeave)
    reducedMotionQuery?.removeEventListener('change', handleMotionPreferenceChange)
    resizeObserver?.disconnect()
    intersectionObserver?.disconnect()
    renderer?.setAnimationLoop(null)

    if (loadedLogo) {
      logoMaterial = null
      disposeObject(loadedLogo)
    } else {
      logoMaterial?.dispose()
      logoMaterial = null
    }

    renderer?.dispose()
    renderer?.domElement.remove()
    loadedLogo = null
    modelLargestDimension = 0
    spinPivot = null
    modelPivot = null
    scene = null
    camera = null
    renderer = null
  }
}
