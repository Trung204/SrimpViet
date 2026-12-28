const {app, BrowserWindow, session, Menu} = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const web = fs.existsSync(path.join(__dirname,'web')) ? path.join(__dirname,'web') : path.join(__dirname,'..','web');
let win;
app.setName('SrimpViet');
const start = () => {
  win = new BrowserWindow({
    title:'SrimpViet', width:1370, height:810, minWidth:400, minHeight:350,
    backgroundColor:'#071e22', icon:path.join(web,'art','icon512.png'),show:false,
    autoHideMenuBar:true, webPreferences:{
      nodeIntegration:false,contextIsolation:true,sandbox:true,webSecurity:true
    }
  });
  Menu.setApplicationMenu(null);
  win.webContents.setWindowOpenHandler(()=>({action:'deny'}));
  win.webContents.on('will-navigate',e=>e.preventDefault());
  win.webContents.on('before-input-event',(e,k)=>{
    if (k.type==='keyDown' && k.key==='F11' && !k.isAutoRepeat){
      win.setFullScreen(!win.isFullScreen());e.preventDefault()
    }
    if(k.key==='Escape' && win.isFullScreen())win.setFullScreen(false);
  });
  win.once('ready-to-show',()=>win.show());
  win.loadFile(path.join(web,'index.html'));
};
if(!app.requestSingleInstanceLock())app.quit();
else{
  app.on('second-instance',()=>{if(win){if(win.isMinimized())win.restore();win.focus()}});
  app.whenReady().then(()=>{
    session.defaultSession.setPermissionRequestHandler((_contents,_permission,cb)=>cb(false));
    session.defaultSession.webRequest.onBeforeRequest({urls:['http://*/*','https://*/*']},(_info,cb)=>cb({cancel:true}));
    start();
  });
  app.on('window-all-closed',()=>app.quit());
}
