const database = 'christmas-tree'
const store = 'gallery'
export function photoStorage(action, value) {
  return new Promise((resolve,reject)=>{
    const request=indexedDB.open(database,1)
    request.onupgradeneeded=()=>{
      if(!request.result.objectStoreNames.contains(store))request.result.createObjectStore(store,{keyPath:'id'})
    }
    request.onerror=()=>reject(request.error)
    request.onsuccess=()=>{
      const db=request.result
      const tx=db.transaction(store,action==='getAll'?'readonly':'readwrite')
      const table=tx.objectStore(store)
      const result=action==='getAll'?table.getAll():table[action](value)
      tx.oncomplete=()=>{ db.close(); resolve(result.result) }
      tx.onabort=tx.onerror=()=>{ db.close(); reject(tx.error??result.error) }
    }
  })
}

const builtInPhotos = [
  { id: 'default-1', name: '极光雪夜木屋', file: 'photos/photo-01.jpg' },
  { id: 'default-2', name: '极光蒸汽列车', file: 'photos/photo-02.jpg' },
  { id: 'default-3', name: '雪夜圣诞集市', file: 'photos/photo-03.jpg' },
  { id: 'default-4', name: '极光雪原驯鹿', file: 'photos/photo-04.jpg' },
  { id: 'default-5', name: '圣诞雪花水晶球', file: 'photos/photo-05.jpg' },
  { id: 'default-6', name: '圣诞夜热可可', file: 'photos/photo-06.jpg' },
  { id: 'default-7', name: '松果花环烛光', file: 'photos/photo-07.jpg' },
  { id: 'default-8', name: '壁炉圣诞礼盒', file: 'photos/photo-08.jpg' },
]

export function defaultPhotos() {
  return builtInPhotos.map(item => ({
    id: item.id,
    name: item.name,
    url: import.meta.env.BASE_URL + item.file + '?v=2',
    default: true,
  }))
}

export function localRead(key,fallback) {
  try { return JSON.parse(localStorage.getItem(key))??fallback }
  catch { return fallback }
}
export function localWrite(key,value) {
  try { localStorage.setItem(key,JSON.stringify(value)) } catch {}
}

export function dateCountdown(now) {
  const y=now.getFullYear()
  const holiday=new Date(y,11,25)
  const festive=now>=holiday && now<new Date(y,11,26)
  if(now>=new Date(y,11,26))holiday.setFullYear(y+1)
  const seconds=Math.max(0,Math.ceil((holiday-now)/1000))
  return { festive, values:[Math.floor(seconds/86400),Math.floor(seconds/3600)%24,Math.floor(seconds/60)%60,seconds%60] }
}
