import {random,finite,positive,unit,cellSeed} from './seed.js'
import {produceProfiles} from './species.js'

function bed(height,length,rowSpacing,maturity,rows){
  return Object.freeze({height,length,rowSpacing,maturity,moisture:.54,disturbance:.1,
    rows:Object.freeze(rows.map(row=>Object.freeze(row)))})
}

const roots=['carrot','beetroot','potato','beet']
export const bedProfiles=Object.freeze({
  vegetables:bed(1.82,6.2,1.24,.81,[
    ['bean','cucumber'],['tomato','bellPepper'],['cabbage','pumpkin']
  ]),
  fruitGarden:bed(1.65,6.6,1.35,.8,[
    ['fig','raspberry'],['blueberry','gooseberry'],['strawberry']
  ]),
  rootBed:bed(.65,4.24,.67,.734,[roots,roots,roots])
})

const pitch={potato:.54,beet:.4}
const clamp=v=>Math.min(1,Math.max(0,v))

// Local metres. +Z is the front of the bed. The slot owns its jitter,
// vigour and variant, so a masked-out plant never shifts its neighbours.
// The result is a serializable planting plan, with no terrain or GPU state.
export function getBedPlan(options={}){
  const {biome='vegetables',seed=713,density=1,moistureAt,disturbanceAt,
    densityAt,heightScaleAt}=options
  if(!Object.hasOwn(bedProfiles,biome))throw new RangeError('Unknown bed biome')
  const profile=bedProfiles[biome]
  const {length=profile.length,rowSpacing=profile.rowSpacing,
    moisture=profile.moisture,disturbance=profile.disturbance}=options
  if(!Number.isSafeInteger(seed))throw new RangeError('seed must be an integer')
  positive(length,'length')
  positive(rowSpacing,'rowSpacing')
  positive(density,'density')
  unit(moisture,'moisture')
  unit(disturbance,'disturbance')
  for(const [name,fn] of Object.entries({moistureAt,disturbanceAt,densityAt,heightScaleAt})){
    if(fn!=null&&typeof fn!=='function')throw new TypeError(name+' must be a function')
  }
  const roots={},rows=[]
  const lift=biome==='rootBed'
  for(const [row,names] of profile.rows.entries()){
    const z=(row-1)*rowSpacing
    const width=length/names.length
    const sections=[]
    for(const [section,species] of names.entries()){
      const type=produceProfiles[species]
      const spacing=pitch[species]??type.rowSpacing
      const start=width*section-length/2
      const list=roots[species]??=[]
      const offset=list.length
      // The unjittered cell owns the plant's envelope. Even at high
      // density keep room for the crown on both sides of each section.
      const count=Math.max(0,Math.min(Math.floor(width/(spacing*.76)),
        Math.round(width*density/spacing)))
      const step=width/Math.max(1,count)
      for(let i=0;i<count;i++){
        const rng=random(cellSeed(seed,i,row*16+section))
        const x=start+(i+.5+(rng()-.5)*.136)*step
        const depth=z+(rng()-.5)*Math.min(rowSpacing*.17,lift?.042:.21)
        const cover=densityAt?clamp(finite(densityAt(x,depth),'densityAt result')):1
        const open=disturbanceAt?unit(disturbanceAt(x,depth),'disturbanceAt result'):disturbance
        if(rng()>=cover*(1-clamp((open-.15)/.85)))continue
        const damp=moistureAt?unit(moistureAt(x,depth),'moistureAt result'):moisture
        const size=heightScaleAt?positive(heightScaleAt(x,depth),'heightScaleAt result'):1
        const vigor=clamp(.19+.55*damp+(rng()-.5)*.29)
        const scale=size*(.81+.18*rng()+.19*vigor)
        const yaw=species==='pumpkin'?(rng()-.5)*.46:rng()*2*Math.PI
        // Shuffle short runs of three to avoid long repetitions of one
        // silhouette. Thinning never reassigns the remaining variants.
        const group=cellSeed(seed^0x36b13e,Math.floor(i/3),row*16+section)
        const variant=((group>>>1)+(group&1?i:2*i))%3
        list.push({x,z:depth,scale,yaw,variant,vigor})
      }
      sections.push({species,start,end:start+width,offset,count:list.length-offset})
    }
    rows.push({z,sections})
  }
  return {biome,seed,length,rowSpacing,rows,roots}
}
