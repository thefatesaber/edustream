#!/bin/bash
set -e

# Install Node.js 20
curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
apt-get install -y nodejs git

# Install Playwright system dependencies
npx playwright install-deps chromium

# Clone and setup the microservice
cd /opt
git clone https://github.com/isaacpoirier1345/EduStream.git
cd EduStream/omnivox-service

# Install dependencies and build
npm ci
npx playwright install chromium
npm run build

# Create systemd service for auto-restart
cat > /etc/systemd/system/omnivox-service.service << 'SVCEOF'
[Unit]
Description=Omnivox Scraper Microservice
After=network.target

[Service]
Type=simple
User=root
WorkingDirectory=/opt/EduStream/omnivox-service
ExecStart=/usr/bin/node dist/server.js
Restart=always
RestartSec=5
Environment=PORT=3001

[Install]
WantedBy=multi-user.target
SVCEOF

systemctl daemon-reload
systemctl enable omnivox-service
systemctl start omnivox-service
