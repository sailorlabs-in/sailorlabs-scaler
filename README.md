# SailorScaler 🚢⚡

A production-quality **autoscaling reverse proxy** built with NestJS, designed for homelabs with a Raspberry Pi (always-on primary) and a desktop PC (secondary, normally off).

When the Pi gets overloaded, SailorScaler:
1. Detects high CPU/RAM usage via `systeminformation`
2. Identifies the responsible service
3. Wakes the desktop PC via **Wake-on-LAN**
4. Waits until the PC is healthy
5. Routes most traffic to the PC
6. Scales back down when load drops
7. Shuts the PC down

---

## Tech Stack

| Package | Role |
|---------|------|
| `@nestjs/*` | Application framework |
| `systeminformation` | CPU / RAM / network metrics |
| `@nestjs/schedule` | Cron / interval scheduling |
| `dockerode` | Docker container management |
| `http-proxy` | Reverse proxy forwarding |
| `wake_on_lan` | Magic packet (WoL) |
| `js-yaml` | YAML config parsing |

---

## Project Structure

```
src/
├── main.ts                   # Bootstrap
├── app.module.ts             # Root module
├── config/                   # Config module (Phase 1)
├── metrics/                  # Metrics collection (Phase 1)
├── scheduler/                # Interval scheduler (Phase 1)
├── health/                   # Health endpoints + checker (Phase 1 + 2 stub)
├── docker/                   # DockerService stub (Phase 2)
├── proxy/                    # ProxyService stub (Phase 2)
├── traffic/                  # TrafficService stub (Phase 2)
├── scaler/                   # ScalerService stub (Phase 2)
├── wol/                      # WakeOnLanService stub (Phase 2)
├── nodes/                    # NodeManager stub (Phase 2)
└── common/                   # Logger, exceptions
```

---

## Getting Started

### Prerequisites

- Node.js >= 20
- npm >= 9

### Install

```bash
npm install
```

### Configure

Copy and edit the example config:

```bash
cp config.yaml my-config.yaml
# Edit my-config.yaml with your node IPs and MAC addresses
```

### Run (development)

```bash
npm run start:dev
```

The app will start on **port 3000** by default (configurable via `PORT` env var).

---

## API Reference

### `GET /health`

Returns application liveness status.

```json
{ "status": "healthy" }
```

### `GET /metrics`

Returns current system metrics sampled every second.

```json
{
  "cpu": {
    "currentLoad": 12.5,
    "currentLoadUser": 8.3,
    "currentLoadSystem": 4.2
  },
  "memory": {
    "total": 8589934592,
    "free": 4294967296,
    "used": 4294967296,
    "usedPercent": 50.0
  },
  "load": {
    "avgLoad": 0.45,
    "currentLoad": 12.5
  },
  "uptime": 86400,
  "network": [
    {
      "iface": "eth0",
      "rxSec": 1024,
      "txSec": 512
    }
  ],
  "collectedAt": "2025-01-01T00:00:00.000Z"
}
```

---

## Phases

### Phase 1 ✅ (Implemented)
- Config module (YAML parsing + validation)
- Metrics module (systeminformation collector)
- Scheduler module (1-second interval)
- Health endpoint

### Phase 2 🔧 (Stubs / Interfaces Only)
- DockerService — container management via Dockerode
- ProxyService — HTTP reverse proxy routing
- TrafficService — weighted traffic distribution
- ScalerService — orchestrates scale-up/down decisions
- WakeOnLanService — sends WoL magic packets
- NodeManager — maintains state of all nodes
- HealthChecker — pings remote nodes until healthy

---

## Architecture Decisions

- **Clean Architecture**: Each concern is isolated in its own module. No business logic in controllers.
- **Dependency Injection**: All services use NestJS DI container.
- **Structured Logging**: `LoggerService` wraps NestJS `Logger` — no `console.log` anywhere.
- **Strict TypeScript**: `noImplicitAny`, `strictNullChecks`, explicit return types on public methods.
- **DTOs for all responses**: Every endpoint has a dedicated DTO describing its shape.

---

## License

MIT
