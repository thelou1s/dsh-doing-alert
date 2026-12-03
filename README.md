# dsh-doing-alert

DeepSeek Harness 插件：agent 干活时循环「滴」一声，等你确认（审批 / 提问）时每几秒「滴滴」两声。

- 干活的提示音间隔、等待确认的提示音间隔、音量，都在 设置 → dsh-doing-alert 里调
- 只有真正需要你出手时才告警，跑完就停
- 配置存在 `~/.dsh/dsh-doing-alert.config.json`，重启后保留

## 设置项

| 项 | 范围 | 默认 | 说明 |
|---|---|---|---|
| Doing alert / Confirm alert | — | — | 两种提示音的开关 |
| Alert volume | 0–100% | 8% | 两种音共用，存 0–1 |
| Doing interval(s) | 0.5–5.0 | 1.2 | 干活时的「滴」间隔 |
| Confirm interval(s) | 0.5–5.0 | 1.5 | 等待确认时每轮「滴滴」的间隔 |

## HTTP 路由

| 方法 | 路径 | 说明 |
|---|---|---|
| `GET` / `HEAD` | `/dsh-doing-alert/config` | 读取 `{ intervalSec, volume, alertIntervalSec }` |
| `POST` | `/dsh-doing-alert/config` | 写入配置，返回 `{ saved, intervalSec, volume, alertIntervalSec }` |

### 来源校验

这两条路由**只接受同源请求**：

- 带 `Origin` 头：必须与 `Host` 完全一致（协议之外的主机:端口相同），否则 `403 {"error":"cross-origin request rejected"}`
- `Origin: null`（沙箱 iframe、`file://` 页面）：`403`
- 不带 `Origin`：看 `Sec-Fetch-Site`，`same-origin` / `none` 放行，`cross-site` 等一律 `403`
- 缺 `Host` 的畸形请求：`403`

换句话说，你浏览器里打开的任意网页都没法偷偷读改本机这份配置。回归测试：

```bash
npm test        # node tests/origin-check.mjs
```

## 安装

```bash
dsh plugin add dsh-doing-alert
```

或本地开发时在 profile 里用 `link:` 指向本目录。

## License

MIT
