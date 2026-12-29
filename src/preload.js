const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('desktop',{
  async call(action,p){
    const result=await ipcRenderer.invoke('sprout',action,p);
    if(result.error)throw Error(result.error);
    return result.data;
  },
  listen(fn){ipcRenderer.on('progress',(_event,p)=>fn(p))}
});
