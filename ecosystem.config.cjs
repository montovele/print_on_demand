module.exports = {
  apps: [
    {
      name: "print-on-demand-api",
      cwd: "/var/www/ssaxxon/print_on_demand",
      script: "apps/api/dist/server.js",
      interpreter: "node",
      exec_mode: "fork",
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: "500M",
      env: {
        NODE_ENV: "production",
        API_PORT: "4099",
        WEB_ORIGIN: "https://print.ssaxxon.com",
        COOKIE_SECURE: "true",
      },
    },
  ],
};
