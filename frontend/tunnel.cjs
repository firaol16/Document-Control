const localtunnel = require('localtunnel');

(async () => {
  try {
    const tunnel = await localtunnel({ port: 5173, subdomain: 'yekatit12-doc-control' });
    console.log("Tunnel is live at:", tunnel.url);

    tunnel.on('close', () => {
      console.log("Tunnel closed");
    });
    
    tunnel.on('error', (err) => {
      console.error("Tunnel error:", err);
    });
  } catch(e) {
    console.error("Failed to start tunnel:", e);
  }
  
  // Keep process alive
  setInterval(() => {}, 1000 * 60 * 60);
})();
