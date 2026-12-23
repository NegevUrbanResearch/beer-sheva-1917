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
const args = process.argv.slice(2)
const late = args.includes('--1948')
const mandate = late || args.includes('--mandate')
const out = args.find(arg => !arg.startsWith('--')) ?? (late ? 'output/4b2-final/life' : mandate ? 'output/mandate-life' : 'output/life')
const views = late ? [
  ['square', [112, 368, 9], [88, 347, 1.2]],
  ['oblique', [137, 390, 32], [82, 340, 1.3]],
  ['traders', [86, 348, 1.68], [82, 337, 1.18]],
  ['textiles', [81.3, 343.1, 1.6], [78, 338, 1.33]],
  ['grain', [89.1, 341.6, 1.56], [87.4, 337, 1]],
  ['pottery', [90.2, 342.1, 1.6], [92, 337, 1.11]],
  ['produce', [94.1, 343.4, 1.62], [99, 341, 1.12]],
  ['donkeys', [85.9, 347.7, 1.5], [89, 350, .82]],
  ['flock', [94.4, 342.6, 1.07], [91.42, 345.65, .58]],
  ['shepherds', [99.6, 358.65, 1.57], [102.5, 362.58, .86]],
  ['lorry', [80.2, 368.8, 1.56], [73.894, 370.259, 1.24]],
  ['lorry-tires', [77.6, 366.7, .28], [73.894, 370.259, .6]],
  ['saloon', [-313.55, 201.34, 1.36], [-308.053, 201.326, .86]],
  ['saloon-tires', [-310.9, 204.45, .26], [-308.053, 201.326, .44]],
  ['main', [-321.9, 191.7, 4.2], [-298, 213, 1.1]],
  ['police', [-422.4, 169.1, 1.65], [-426.5, 173.1, 1.26]],
  ['guard', [-422.8, 174.2, 1.55], [-424.903, 176.824, 1.09]],
  ['window', [-429.9, 166.3, 1.72], [-433.2, 170.4, 2.12]],
  ['gate', [-419.518, 166.81, 1.68], [-428, 176, 3.95]],
  ['court', [-438.8, 188.1, 1.68], [-451, 201, 2.42]],
  ['court-bench', [-446.7, 205.3, 1.6], [-450, 211.8, 1.08]],
  ['memorial-front', [-371.661, 182.779, 1.68], [-377.085, 188.66, 1.79]],
  ['memorial-back', [-382.509, 194.54, 1.68], [-377.085, 188.66, 1.79]],
  ['garden', [-366.1, 198.8, 1.65], [-377.085, 188.66, 1.24]],
  ['khan', [19.64, 294.54, 1.68], [25.24, 276.82, 1.25]],
  ['well', [650.16, 704.83, 1.68], [645.16, 713.83, 1.1]],
  ['square-motion', [112, 368, 9], [88, 347, 1.2], 1.25],
] : mandate ? [
  ['lorry', [44, 284, 1.55], [50.12, 283.43, 1.12]],
  ['wheel-level', [46.85, 280.11, 0.34], [50.12, 283.43, 0.66]],
  ['rear-wheels', [54.88, 284, 0.29], [51.35, 282.43, 0.45]],
  ['shops', [48, 302, 1.7], [36, 291, 1.9]],
  ['arcade', [36.62, 290.37, 1.68], [43, 280, 1.5]],
  ['interior', [41.2, 288.42, 1.5], [37.94, 286.05, 1.4]],
  ['market-yard', [19.64, 294.54, 1.68], [25.24, 276.82, 1.25]],
  ['canopy', [30.6, 284.95, 1.68], [22.5, 277.73, 1.05]],
  ['scales', [27.9, 276.35, 1.51], [25.05, 277.5, 0.96]],
  ['scales-work', [27.9, 276.35, 1.51], [25.05, 277.5, 0.96], 1.2],
  ['carpets', [15.6, 282.11, 1.56], [10.45, 278.32, 1.19]],
  ['garden', [-368.8, 194.2, 1.72], [-377.08, 188.66, 3.28]],
  ['bust', [-383, 197.65, 1.63], [-377.08, 188.66, 3.32]],
  ['garden-path', [-365.6, 191.4, 1.55], [-363, 189.3, 1.1]],
  ['garden-talk', [-365.6, 191.4, 1.55], [-363, 189.3, 1.1], 1.5],
  ['mosque', [-379.6, 135.5, 1.68], [-380.36, 119, 2.14]],
  ['civic', [-404.42, 166.85, 1.65], [-406.74, 163.57, 1.09]],
  ['cafe', [-249.6, 348, 1.6], [-245.5, 345.8, 1.1]],
  ['market-street', [-326, 284, 1.67], [-275, 331, 1.5]],
  ['infill', [-145.11, 72.45, 1.68], [-141.79, 69.24, 1.15]],
  ['well', [650.16, 704.83, 1.68], [645.16, 713.83, 1.1]],
  ['goods-yard', [-278, -29, 20], [-287, -78, 1.1]],
  ['dock', [-288, -55, 1.2], [-277, -58, 0.74]],
] : [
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
  await page.goto(server.resolvedUrls.local[0] + 'tools/life.html?era=' + (late ? '1948' : mandate ? '1930' : '1917'))
  await page.waitForFunction(() => !!window.capture)
  const captures = new Map()
  for (const [name, ...args] of views) {
    const { png, calls } = await page.evaluate(args => window.capture(...args), args)
    console.log(name, calls, 'draw calls with cached shadows')
    const frame = Buffer.from(png.split(',')[1], 'base64')
    await writeFile(out + '/' + name + '.png', frame)
    captures.set(name, frame)
  }
  const motions = late ? [['square', 'square-motion']] : mandate ? [['scales', 'scales-work'], ['garden-path', 'garden-talk']] : [
    ['gardener', 'gardener-draw'], ['gardener-draw', 'gardener-lift'],
    ['seller', 'seller-lift'], ['walker', 'stride'], ['pair', 'gesture']]
  for (const [a, b] of motions)
    assert.ok(!captures.get(a).equals(captures.get(b)), a + ' did not move')
  assert.equal(await page.evaluate(() => window.gates()), late ? 73 : mandate ? 24 : 15)
  const crowd = await page.evaluate(() => window.crowd())
  console.log(crowd)
  if (mandate) {
    assert.ok(late ? crowd.people >= 80 && crowd.people <= 110 : crowd.people >= 65 && crowd.people <= 80)
    assert.ok(crowd.samples.slice(0, -1).every(view => view.moving > 0))
    const contacts = await page.evaluate(() => window.contacts())
    await writeFile(out + '/contacts.json', JSON.stringify(contacts, null, 2) + '\n')
    console.log('Ground clearance in metres', contacts.feet, 'tires', contacts.tires.length,
      'hooves', contacts.hooves.length, 'maximum absolute tire or hoof gap',
      Math.max(...contacts.tires.concat(contacts.hooves).map(Math.abs)))
    assert.equal(contacts.tires.length, late ? 10 : 6)
    if (late) {
      assert.ok(crowd.sheep >= 2 && crowd.donkeys >= 2)
      assert.equal(contacts.hooves.length, 4 * (crowd.sheep + crowd.donkeys))
      assert.ok(contacts.hooves.every(gap => Math.abs(gap) < 0.001), 'Hoof off the ground')
    }
    assert.ok(contacts.tires.every(gap => Math.abs(gap) < 0.001), 'A tire is off the road')
    assert.deepEqual(Object.keys(contacts.feet).sort(), ['idle', 'sit', 'talk', 'walk', 'work'])
    for (const [clip, range] of Object.entries(contacts.feet))
      assert.ok(range.every(gap => Math.abs(gap) < 0.001), clip + ' feet off the street')
  } else {
    assert.ok(crowd.people >= 45 && crowd.people <= 60)
    assert.ok(crowd.tris[0] >= 1500 && crowd.tris[1] <= 3000)
  }
  assert.ok(crowd.samples[0].moving >= 15)
  assert.equal(crowd.samples.at(-1).moving, 0)
  for (const { visible, moving } of crowd.samples) {
    if (!late) assert.ok(moving <= 25)
    assert.equal(visible, moving)
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await server.close()
}
