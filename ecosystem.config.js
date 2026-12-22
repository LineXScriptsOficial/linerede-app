// PM2: npm run setup && pm2 start ecosystem.config.js && pm2 save
module.exports = {
  apps: [
    {
      name: 'line-rede',
      script: 'server.js',
      instances: 1,
      exec_mode: 'fork',
      autorestart: true,
      max_memory_restart: '400M',
      env: { NODE_ENV: 'production' },
      error_file: './logs/erro.log',
      out_file: './logs/saida.log',
      time: true
    },
    {
      name: 'line-rede-saques',
      cwd: './painel-saques',
      script: 'server.js',
      autorestart: true,
      env: { NODE_ENV: 'production', HOST: '127.0.0.1', PORT: 4000 }
    }
  ]
};
