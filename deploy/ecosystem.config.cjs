// PM2 process file for the Oracle server. Copied to ~/ecosystem.config.cjs.
// cwd points at the app inside the `current` symlink, so a deploy only has to
// move the symlink and reload. It must be apps/web because the Quran data is
// read from ./public/quran relative to the working directory.
module.exports = {
  apps: [
    {
      name: "learn-quran",
      cwd: "/home/ubuntu/current/apps/web",
      script: "pnpm",
      args: "start",
      interpreter: "none",
      exec_mode: "fork",
      env: {
        NODE_ENV: "production",
        // nginx (site "learn-quran") proxies the public domain to this port.
        PORT: "3000",
      },
    },
  ],
};
