import {Vector3} from 'three'
import {cellSeed,finite,positive,unit} from './seed.js'

// One scratch record per generator. The visitor can fill it in place or
// return its own { height, normal }. Coordinates and normals are local.
export function surfaceReader(surfaceAt){
  if(surfaceAt==null)return null
  if(typeof surfaceAt!=='function')throw new TypeError('surfaceAt must be a function')
  const normal=new Vector3()
  const target={height:0,normal}
  const grade={height:0,sx:0,sz:0}
  return (x,z)=>{
    target.height=NaN
    target.normal=normal.set(NaN,NaN,NaN)
    const result=surfaceAt(x,z,target)??target
    const n=result.normal
    const ny=finite(n?.y??n?.[1],'surfaceAt normal.y')
    if(ny<=0)throw new RangeError('surfaceAt needs an upward normal')
    grade.height=finite(result.height,'surfaceAt height')
    const xNormal=finite(n?.x??n?.[0],'surfaceAt normal.x')
    const zNormal=finite(n?.z??n?.[2],'surfaceAt normal.z')
    grade.sx=finite(-xNormal/ny,'surfaceAt slope x')
    grade.sz=finite(-zNormal/ny,'surfaceAt slope z')
    return grade
  }
}

// Fixed placements keep their own harvest state. Copy the amounts so
// runtime edits never mutate the host's planting plan.
export function fruitAmounts(roots){
  return Float32Array.from(roots,root=>unit(root.fruit??1,'root.fruit'))
}

// A fixed layout can be shared by the renderer and a baked stand. Horizontal
// coordinates identify each plant, even when the host reorders the array.
// Explicit y takes precedence for shelves, planters and water surfaces.
export function placedRoots(roots,options,variants,distance=0){
  if(!Array.isArray(roots))throw new TypeError('roots must be an array')
  const surface=surfaceReader(options.surfaceAt)
  const {heightAt,windExposureAt,seed=713}=options
  finite(seed,'seed')
  const array=new Float32Array(roots.length*12),families=new Uint8Array(roots.length)
  for(const [i,root] of roots.entries()){
    const x=finite(root?.x,'root.x'),z=finite(root?.z,'root.z')
    const h=cellSeed(seed,Math.round(x*1000),Math.round(z*1000))
    const variant=root.variant??(h>>>0)%variants
    if(!Number.isInteger(variant)||variant<0||variant>=variants)throw new RangeError('Invalid root variant')
    const yaw=finite(root.yaw??0,'root.yaw')
    const scale=positive(root.scale??1,'root.scale')
    const vigor=unit(root.vigor??.5,'root.vigor')
    const wind=unit(windExposureAt?.(x,z)??1,'windExposureAt result')
    const ground=root.y==null?surface?.(x,z):null
    const y=finite(root.y??ground?.height??(heightAt?heightAt(x,z):0),'root height')
    const variation=((h&65535)+.5)/65536
    families[i]=variant
    array.set([x,y,z,scale,Math.cos(yaw),Math.sin(yaw),vigor,variation,wind,distance,
      ground?.sx??0,ground?.sz??0],12*i)
  }
  return {array,families,count:roots.length}
}
