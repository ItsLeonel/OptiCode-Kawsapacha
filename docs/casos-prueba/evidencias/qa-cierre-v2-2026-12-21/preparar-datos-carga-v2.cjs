'use strict'
// Execute from backend/ after migrating and seeding an isolated database.
const path = require('node:path')
const { createRequire } = require('node:module')
const { randomBytes } = require('node:crypto')
const assert = require('node:assert/strict')
const fromBackend = createRequire(path.join(process.cwd(), 'package.json'))
const { PrismaClient } = fromBackend('@prisma/client')
const bcrypt = fromBackend('bcryptjs')
const dbUrl = process.env.DATABASE_URL || ''
assert.match(dbUrl, /^file:\/tmp\/kawsapacha-qa-[a-z0-9-]+\/load\.sqlite$/, 'Only a dedicated temporary QA database is allowed')
assert.match(process.env.QA_TEST_PASSWORD || '', /^[A-Za-z0-9]{20,72}$/, 'Set QA_TEST_PASSWORD for an active test user only')
const db = new PrismaClient()
async function seed() {
  const groups = ['Pichincha', 'Guayas', 'Napo', 'Galápagos']
  assert.equal(await db.community.count(), 0, 'Database must have no communities')
  assert.equal(await db.realGarden.count(), 0, 'Database must have no gardens')
  assert.equal(await db.user.count(), 0, 'Database must have no users')
  const passHash = await bcrypt.hash(process.env.QA_TEST_PASSWORD, 12)
  for (let i = 0; i < 40; i++) {
    const userId = 'qa-load-user-'+i, communityId = 'qa-load-community-'+i, province = groups[i%4]
    await db.user.create({data:{id:userId,name:'QA Carga '+i,email:'qa-carga-'+i+'@example.test',passwordHash:i===0?passHash:randomBytes(32).toString('hex'),isActive:i===0}})
    await db.community.create({data:{id:communityId,name:'Comunidad QA '+i,responsible:'Equipo QA',location:province,description:'Datos sintéticos',province,status:'APPROVED',creatorId:userId}})
    for(let j=0;j<3;j++) await db.realGarden.create({data:{name:'Huerto QA '+i+'-'+j,kind:['ground','pots','vertical'][j],areaM2:20,province,provinceCode:['17','09','15','20'][i%4],latitude:[-.22,-2.18,-1,-.6][i%4],longitude:[-78.5,-79.9,-77.8,-90.5][i%4],createdById:userId,communityId,reviewStatus:'APPROVED'}})
  }
  console.log(JSON.stringify({users:await db.user.count(),communities:await db.community.count(),gardens:await db.realGarden.count(),catalog:await db.medicinalCatalog.count()}))
}
seed().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>db.$disconnect())
