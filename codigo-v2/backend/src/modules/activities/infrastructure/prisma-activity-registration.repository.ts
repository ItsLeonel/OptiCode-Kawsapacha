import { validateStage } from '../domain/postharvest'
import { prisma } from '../../../infrastructure/database/prisma'
import type { ActivityRegistrationRepository, ActivityInputData, EvidenceInputData } from '../application/ports/activity-registration.repository'

export const prismaActivityRegistrationRepository:ActivityRegistrationRepository={
 findClientActivity(clientActivityId){
  return prisma.gardenActivity.findUnique({
   where:{clientActivityId},
   include:{evidences:true,actorUser:{select:{id:true,name:true,email:true}}},
  })
 },
 findPlantInPlot(gardenId,plotIndex){
  return prisma.cultivatedPlant.findFirst({
   where:{realGardenId:gardenId,plotIndex,archivedAt:null,lifecycleStatus:{not:'REMOVED'}},
   include:{species:true},
  })
 },
 findPlant(id){
  return prisma.cultivatedPlant.findUnique({where:{id},include:{species:true}})
 },
 findPlantForCare(id){
  return prisma.cultivatedPlant.findUnique({where:{id},include:{species:true,careLogs:true}})
 },
 async createCareLog(data){
  return prisma.careLog.create({data})
 },
 async findRecentHilling(plantId,fromDate){
  const recent=await prisma.gardenActivity.findFirst({
   where:{plantId,type:'hilling',voidedAt:null,performedDate:{gte:fromDate}},
  })
  return Boolean(recent)
 },
 createActivity(data:ActivityInputData){
  if(data.type !== 'postharvest') return prisma.gardenActivity.create({data})
  // Leer el historial y escribir en la misma transacción evita dos etapas iguales en paralelo.
  return prisma.$transaction(async tx => {
   const details = JSON.parse(data.details)
   const active = { gardenId: data.gardenId, voidedAt: null, reviewStatus: 'APPROVED' }
   const harvest = await tx.gardenActivity.findFirst({
    where: { ...active, id: details.sourceHarvestId, type: 'harvest' },
    select: { performedDate: true, plotIndex: true },
   })
   const stages = await tx.gardenActivity.findMany({
    where: { ...active, type: 'postharvest', plotIndex: data.plotIndex },
    select: { performedDate: true, plotIndex: true, details: true },
   })
   validateStage(details, data.performedDate, data.plotIndex ?? null, harvest, stages)
   return tx.gardenActivity.create({data})
  })
 },
 async createEvidence(data:EvidenceInputData){await prisma.activityEvidence.create({data})},
 findFullActivity(id){
  return prisma.gardenActivity.findUnique({
   where:{id},
   include:{
    evidences:true,
    actorUser:{select:{id:true,name:true,email:true}},
    plant:{select:{id:true,customName:true,plotIndex:true,species:true}},
   },
  })
 },
}
