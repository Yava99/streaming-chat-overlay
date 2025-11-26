// core/http/HttpServer.js
const express = require('express');
const path = require('path');

class HttpServer {
  constructor(port = 3000) {
    this.app = express();
    this.port = port;

    // ✅ Ajout : servir le dossier public
    const publicDir = path.resolve(__dirname, '../../public');
    this.app.use(express.static(publicDir));
    console.log(`📂 Fichiers statiques servis depuis: ${publicDir}`);
  }

  registerRoute(path, handler) {
    this.app.use(path, handler);
    console.log(`🧩 Route enregistrée : ${path}`);
  }

  start() {
    return new Promise((resolve) => {
      this.app.listen(this.port, () => {
        console.log(`🚀 Serveur HTTP prêt sur http://localhost:${this.port}`);
        resolve();
      });
    });
  }

  getApp() {
    return this.app;
  }
}

module.exports = new HttpServer(process.env.HTTP_PORT || process.env.PORT || 3000);
