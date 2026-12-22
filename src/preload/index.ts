import { contextBridge } from 'electron'
import { version } from '../../package.json'

contextBridge.exposeInMainWorld('poco', {
  version,
  platform: process.platform,
  arch: process.arch
})
