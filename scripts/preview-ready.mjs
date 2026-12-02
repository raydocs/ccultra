// Normal standalone preview commands have no IPC parent.
if (process.connected) process.once('disconnect',()=>process.exit(0));

export function previewReady(port) {
  if (process.connected) process.send({kind:'preview-ready',port});
}
