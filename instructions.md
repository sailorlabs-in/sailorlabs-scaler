# Setup Guide: Raspberry Pi & Desktop PC Setup for SailorScaler

This guide details how to set up **SailorScaler** in your homelab. It explains what configurations and commands are required on both the **Raspberry Pi (always-on primary)** and the **Desktop PC (wakeable secondary)**.

---

## 📋 Overview of Roles

```
                      [ Client Requests ]
                              │
                              ▼
 ┌────────────────────────────────────────────────────────┐
 │                   Raspberry Pi (Always-On)             │
 │                                                        │
 │  ┌─────────┐   configDir   ┌────────────────────────┐  │
 │  │  nginx  │ ◄──────────── │ SailorScaler (NestJS)  │  │
 │  └────┬────┘  (config reload) └───────────┬────────────┘  │
 └───────┼───────────────────────────────────┼────────────┘
         │ proxy_pass                        │ Wake-on-LAN
         ├─────────────────┐                 │ (Magic Packet)
         ▼ (Primary)       ▼ (Secondary)     ▼
 ┌───────────────┐   ┌────────────────────────────┐
 │  Pi Service   │   │     Desktop PC (Off/On)    │
 │  (Port 3000)  │   │                            │
 └───────────────┘   │  ┌──────────────────────┐  │
                     │  │ Docker Containers    │  │
                     │  │ (relayflow: Port 3000)│  │
                     │  └──────────────────────┘  │
                     └────────────────────────────┘
```

---

## 1. 🖥️ Setup on the Desktop PC (Secondary Node)

The desktop PC normally remains powered off. We must configure it to:
1. Turn on when it receives a Wake-on-LAN (WoL) "Magic Packet" sent by the Raspberry Pi.
2. Enable external access to its Docker daemon so the Pi can launch services.
3. Boot directly into the OS and start the required services.

### Step 1.1: Enable Wake-on-LAN in BIOS/UEFI
1. Reboot the PC and enter the BIOS/UEFI setup utility (usually by pressing `F2`, `F12`, or `DEL`).
2. Navigate to **Advanced Settings** -> **APM Configuration** or **Power Management**.
3. Enable settings such as:
   * **Wake on LAN**
   * **Power On by PCI-E/PCI**
   * **ErP Ready** -> **Disabled** (ErP must be disabled to keep the network card powered while the PC is off).
4. Save and exit.

### Step 1.2: Enable Wake-on-LAN in the OS (Linux Desktop Example)
If your desktop PC runs Linux (e.g., Ubuntu/Debian):

1. Install `ethtool`:
   ```bash
   sudo apt update && sudo apt install -y ethtool
   ```
2. Find the name of your network interface card (NIC):
   ```bash
   ip link
   # Example output interface name: enp3s0
   ```
3. Check if Wake-on-LAN is supported and enabled (`d` means disabled, `g` means enabled):
   ```bash
   sudo ethtool enp3s0 | grep -i "wake-on"
   # Supports Wake-on: pumbg
   # Wake-on: d
   ```
4. Enable Wake-on-LAN (`g` flag):
   ```bash
   sudo ethtool -s enp3s0 wol g
   ```
5. Make this persistent across reboots. Create `/etc/systemd/system/wol.service`:
   ```ini
   [Unit]
   Description=Configure Wake-on-LAN
   After=network.target

   [Service]
   Type=oneshot
   ExecStart=/usr/sbin/ethtool -s enp3s0 wol g

   [Install]
   WantedBy=multi-user.target
   ```
   Enable the service:
   ```bash
   sudo systemctl enable --now wol.service
   ```

### Step 1.3: Enable Wake-on-LAN in the OS (Windows Desktop Example)
If your desktop PC runs Windows:
1. Open **Device Manager**.
2. Expand **Network adapters**, right-click your Ethernet controller, and select **Properties**.
3. Go to the **Power Management** tab and check:
   * *Allow the device to wake the computer*
   * *Only allow a magic packet to wake the computer*
4. Go to the **Advanced** tab, find **Wake on Magic Packet**, and set it to **Enabled**.

### Step 1.4: Enable Docker TCP Socket (Optional - for remote orchestration)
To let SailorScaler spin up Docker containers on your PC:
1. Edit `/lib/systemd/system/docker.service` on the PC:
   ```bash
   sudo systemctl edit docker.service
   ```
2. Add the following to bind Docker to the network interface:
   ```ini
   [Service]
   ExecStart=
   ExecStart=/usr/bin/dockerd -H fd:// -H tcp://0.0.0.0:2375
   ```
3. Restart Docker:
   ```bash
   sudo systemctl daemon-reload
   sudo systemctl restart docker.service
   ```

### Step 1.5: Gather MAC & IP Addresses
On the desktop PC, run:
* **IP Address**: `ip route get 1` (look for `src`)
* **MAC Address**: `ip link show enp3s0` (look for `link/ether`)

*Save these values for the Raspberry Pi config.*

---

## 2. 🍓 Setup on the Raspberry Pi (Primary Node)

The Raspberry Pi runs SailorScaler and nginx. It intercepts traffic and routes it accordingly.

### Step 2.1: Clone & Configure SailorScaler
1. Place the SailorScaler project directory on the Pi.
2. Edit [config.yaml](file:///d:/Workspace/POCS/sailor-scaler/config.yaml):
   ```yaml
   nodes:
     pi:
       address: localhost
       alwaysOn: true
       wakeable: false

     desktop:
       address: 192.168.1.2         # Replace with Desktop IP
       wakeable: true
       mac: 'd8:bb:c1:0e:63:a0'     # Replace with Desktop MAC
       broadcastAddress: '192.168.1.255' # Adjust to your subnet

   services:
     relayflow:
       scalable: true
       nodes:
         pi:
           host: localhost
           port: 3000
         desktop:
           host: 192.168.1.2
           port: 3000
   ```

### Step 2.2: Setup nginx
1. Install nginx on the Pi:
   ```bash
   sudo apt update && sudo apt install -y nginx
   ```
2. Grant permission for SailorScaler to reload nginx without password prompts. Add a rule to the sudoers list:
   ```bash
   echo "sailor-scaler ALL=(ALL) NOPASSWD: /usr/sbin/nginx -s reload" | sudo tee /etc/sudoers.d/sailor-scaler
   sudo chmod 0440 /etc/sudoers.d/sailor-scaler
   ```
3. Create the initial upstream file to avoid nginx startup errors:
   ```bash
   sudo mkdir -p /etc/nginx/conf.d
   sudo tee /etc/nginx/conf.d/sailor-relayflow.conf <<EOF
   upstream relayflow_upstream {
       server localhost:3000 weight=1;
   }
   EOF
   ```
4. Create the main server block routing configuration:
   Create `/etc/nginx/sites-available/relayflow` and link it to `sites-enabled`:
   ```nginx
   server {
       listen 80;
       server_name your-pi-ip-or-domain;

       location / {
           proxy_pass http://relayflow_upstream;
           proxy_http_version 1.1;
           proxy_set_header Host $host;
           proxy_set_header X-Real-IP $remote_addr;
           proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
           proxy_set_header Upgrade $http_upgrade;
           proxy_set_header Connection "upgrade";
       }
   }
   ```
5. Restart nginx:
   ```bash
   sudo systemctl restart nginx
   ```

### Step 2.3: Install and Run SailorScaler
1. Ensure Node.js (version 20+) is installed on the Pi.
2. Build and run:
   ```bash
   npm install
   npm run build
   npm run start:prod
   ```

---

## 3. 🧪 Testing the Setup

To verify that the setup is running correctly:

### Test 1: Healthcheck and Metrics APIs
Ensure SailorScaler is running on the Pi by calling:
```bash
curl http://localhost:3000/api/v1/health
# Should return: {"status":"healthy"}

curl http://localhost:3000/api/v1/metrics
# Should return the CPU, memory, load average and network interface metrics JSON.
```

### Test 2: Triggering Upstream Configuration Updates
When SailorScaler determines that a scale-up is required, check if it writes the configuration correctly:
1. Verify `/etc/nginx/conf.d/sailor-relayflow.conf` changes dynamically to include your Desktop PC backend.
2. Run `sudo nginx -t` to ensure the dynamically generated configuration has no syntax errors.
3. Access your Pi on port 80 to verify that traffic routes to the secondary PC backend seamlessly.
