import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import { AnimationMixer } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { createServer } from 'vite'

async function checkRigs() {
  const { config } = JSON.parse(await readFile('public/eras/1917/world.json', 'utf8'))
  for (const kind of ['person', 'carriage', 'donkey']) {
    const bytes = await readFile('public/' + config.models[kind])
    const { scene, animations } = await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length), '')
    const meshes = scene.getObjectsByProperty('isSkinnedMesh', true)
    assert.equal(meshes.length, kind === 'carriage' ? 2 : 1)
    for (const mesh of meshes) {
      mesh.computeBoundingBox()
      assert.ok(Math.abs(mesh.boundingBox.min.y) < 0.001, kind + ' must stand at ground level')
      assert.ok(mesh.material.roughness >= 0.85 && mesh.material.roughness <= 0.92)
      assert.ok(mesh.geometry.attributes.color && !mesh.material.map)
      const triangles = mesh.geometry.index.count / 3
      if (kind !== 'person') assert.ok(triangles >= 2500 && triangles <= 4000)
    }
    if (kind !== 'person') continue
    const [body] = meshes
    for (const name of ['head', 'face', 'torso', 'hand_r', 'hand_l'])
      assert.ok(body.skeleton.getBoneByName(name), 'Missing socket ' + name)
    assert.deepEqual(animations.map(c => c.name).sort(), ['idle', 'sit', 'talk', 'walk', 'work'])
    const mixer = new AnimationMixer(scene)
    const walk = animations.find(c => c.name === 'walk')
    mixer.clipAction(walk).play()
    for (let i = 0; i <= 24; i++) {
      mixer.setTime(walk.duration * i / 24)
      scene.updateMatrixWorld()
      body.computeBoundingBox()
      assert.ok(Math.abs(body.boundingBox.min.y) < 0.01, 'Walking foot more than 1 cm off ground')
    }
  }
}

await checkRigs()
const out = process.argv[2] ?? 'output/life'
const views = [
  ['walker', [-364, 166.5, 1.65], [-361.24, 164.74, 1]],
  ['gardener', [-366.7, 181.2, 1.55], [-364.6, 178.55, 0.79]],
  ['gardener-draw', [-366.7, 181.2, 1.55], [-364.6, 178.55, 0.79], 2],
  ['gardener-lift', [-366.7, 181.2, 1.55], [-364.6, 178.55, 0.79], 1.2],
  ['seller', [-359.6, 244.8, 1.68], [-357.1, 242.05, 1.03]],
  ['seller-lift', [-359.6, 244.8, 1.68], [-357.1, 242.05, 1.03], 3.7],
  ['court', [-305.65, 360.95, 1.65], [-312.1, 357.1, 2.12]],
  ['trees', [-360.2, 164.5, 2.3], [-341, 145, 4.4]],
  ['coach', [-410.8, 185.8, 1.79], [-405.67, 183, 1.04]],
  ['pair', [-365.6, 191.4, 1.55], [-363, 189.3, 1.1]],
  ['gesture', [-365.6, 191.4, 1.55], [-363, 189.3, 1.1], 1.5],
  ['stride', [-364, 166.5, 1.65], [-361.24, 164.74, 1]],
  ['cafe', [-249.6, 348, 1.6], [-245.5, 345.8, 1.1]],
  ['fruit', [-233.2, 361.8, 1.6], [-229.6, 358.3, 1.1]],
  ['grain', [-315.8, 305, 1.6], [-318.35, 308.3, 1.1]],
  ['donkey', [-307.1, 308, 1.5], [-311.25, 309.65, 0.85]],
  ['rugs', [-298, 318, 1.6], [-302, 323, 1.1]],
  ['market-lane', [-326, 284, 1.67], [-275, 331, 1.5]],
  ['platform', [-658, -329, 1.68], [-669, -331.72, 1]],
  ['station', [-644, -330, 2.05], [-666, -325, 3.25], 0, 'station'],
  ['cab', [-655, -330, 2.4], [-661, -325, 2]],
  ['departure', [-650, -332, 2.3], [-656, -324, 2.6], 10.4],
  ['viaduct', [1020, 960, 14], [1039, 940, 12], 0, 'bridge'],
  ['viaduct-walk', [1002, 977, 1.68], [1039, 940, 10]],
  ['return', [1008, 950, 13.5], [1037, 934, 12], 90.2],
  ['pier', [1031, 940, 1.65], [1038, 935, 0.85]],
  ['fill', [1033, 998, 2.3], [1055, 1008, 2.3]],
  ['trestle-bank', [754, 271, 1.65], [784, 277, 1.5]],
  ['bluff', [-220, 733, 1.65], [-198, 719, 1.1]],
  ['wash', [885, 1050, 138], [1040, 932, 0]],
  ['plain', [-497, 417, 335], [-120, 802, 0]],
  ['road', [-248, 347, 1.65], [-251, 343, 0]],
]
await mkdir(out, { recursive: true })
const server = await createServer({ server: { host: '127.0.0.1', port: 0, hmr: false } })
const browser = await chromium.launch({ channel: 'chrome' })
try {
  await server.listen()
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()) })
  await page.goto(server.resolvedUrls.local[0] + 'tools/life.html')
  await page.waitForFunction(() => !!window.capture)
  const captures = new Map()
  for (const [name, ...args] of views) {
    const { png, calls } = await page.evaluate(args => window.capture(...args), args)
    console.log(name, calls, 'draw calls with cached shadows')
    const frame = Buffer.from(png.split(',')[1], 'base64')
    await writeFile(out + '/' + name + '.png', frame)
    captures.set(name, frame)
  }
  for (const [a, b] of [['gardener', 'gardener-draw'], ['gardener-draw', 'gardener-lift'],
    ['seller', 'seller-lift'], ['walker', 'stride'], ['pair', 'gesture']])
    assert.ok(!captures.get(a).equals(captures.get(b)), a + ' did not move')
  assert.equal(await page.evaluate(() => window.gates()), 15)
  const crowd = await page.evaluate(() => window.crowd())
  console.log(crowd)
  assert.ok(crowd.people >= 45 && crowd.people <= 60)
  assert.ok(crowd.tris[0] >= 1500 && crowd.tris[1] <= 3000)
  assert.ok(crowd.samples[0].moving >= 15)
  assert.equal(crowd.samples.at(-1).moving, 0)
  for (const { visible, moving } of crowd.samples) {
    assert.ok(moving <= 25)
    assert.equal(visible, moving)
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await server.close()
}
