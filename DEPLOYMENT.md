# TimeCapsule 部署文档

本文档适用于“公网静态站 + Basic Auth + 本地加密数据”的部署方式。TimeCapsule 没有后端账号系统，所有记录、照片和音频都存储在访问者浏览器的 IndexedDB 中。

## 部署目标

- 站点只通过 HTTPS 访问。
- 公网入口先经过 Basic Auth。
- 浏览器端必须先设置本地加密密码，未解锁不进入主界面。
- 响应头限制 iframe 嵌入、来源泄露、权限滥用和搜索引擎索引。
- 默认导出加密备份，明文 JSON 只在用户主动勾选时生成。

## 构建产物

在项目根目录执行：

```bash
npm install
npm run lint
npm run build
```

构建产物位于 `dist/`。部署时只需要把 `dist/` 目录发布到静态 Web 根目录，例如 `/var/www/timecapsule/dist`。

## Nginx 部署

### 1. 安装依赖

```bash
sudo apt update
sudo apt install nginx apache2-utils certbot python3-certbot-nginx
```

### 2. 准备站点目录

```bash
sudo mkdir -p /var/www/timecapsule
sudo rsync -av --delete dist/ /var/www/timecapsule/dist/
```

如果服务器不是从当前机器构建，可以先在本机打包，再把 `dist/` 上传到服务器。

### 3. 配置 Basic Auth

```bash
sudo htpasswd -c /etc/nginx/.htpasswd your-user
```

后续新增用户不要带 `-c`，否则会覆盖原文件：

```bash
sudo htpasswd /etc/nginx/.htpasswd another-user
```

### 4. 配置 HTTPS

先把 `deploy/nginx.conf` 里的 `example.com` 替换成真实域名，并确认：

- `root` 指向 `/var/www/timecapsule/dist`
- `auth_basic_user_file` 指向 `/etc/nginx/.htpasswd`
- 证书路径与实际域名一致

复制配置：

```bash
sudo cp deploy/nginx.conf /etc/nginx/sites-available/timecapsule
sudo ln -s /etc/nginx/sites-available/timecapsule /etc/nginx/sites-enabled/timecapsule
```

首次签发证书可以先用 Certbot：

```bash
sudo certbot --nginx -d example.com
```

如果 Certbot 改写了配置，保留 Basic Auth 和安全响应头设置。

### 5. 检查并重载

```bash
sudo nginx -t
sudo systemctl reload nginx
```

## Caddy 部署

Caddy 会自动申请和续期 HTTPS 证书。

### 1. 准备站点目录

```bash
sudo mkdir -p /var/www/timecapsule
sudo rsync -av --delete dist/ /var/www/timecapsule/dist/
```

### 2. 生成 Basic Auth 密码哈希

```bash
caddy hash-password --plaintext 'your-password'
```

把输出写入环境变量或直接替换 `deploy/Caddyfile` 中的 `{$BASIC_AUTH_HASH}`。

### 3. 应用配置

把 `deploy/Caddyfile` 里的 `example.com` 替换成真实域名，然后部署：

```bash
sudo cp deploy/Caddyfile /etc/caddy/Caddyfile
sudo caddy validate --config /etc/caddy/Caddyfile
sudo systemctl reload caddy
```

## 首次打开

1. 浏览器访问 `https://example.com`。
2. 先通过 Basic Auth。
3. 应用会要求设置至少 8 位本地加密密码。
4. 已存在的明文 IndexedDB 数据会在首次设置密码后迁移为加密数据。

密码不会上传，也不会以明文保存。忘记本地加密密码后，浏览器内已有数据无法解密。

## 更新发布

每次更新代码后：

```bash
npm run lint
npm run build
sudo rsync -av --delete dist/ /var/www/timecapsule/dist/
```

如果改动了部署配置：

```bash
sudo nginx -t
sudo systemctl reload nginx
```

或：

```bash
sudo caddy validate --config /etc/caddy/Caddyfile
sudo systemctl reload caddy
```

## 验证清单

### 访问控制

未输入 Basic Auth 凭据时，浏览器只能看到认证弹窗，不能直接进入应用。

### 响应头

```bash
curl -I https://example.com
```

应重点检查：

- `Content-Security-Policy`
- `X-Frame-Options: DENY`
- `Referrer-Policy: no-referrer`
- `Permissions-Policy`
- `X-Robots-Tag: noindex, nofollow, noarchive`
- `X-Content-Type-Options: nosniff`

### 应用行为

- 首次访问必须设置本地加密密码。
- 未解锁时不会进入主界面。
- 新建文字、照片、音频后刷新页面，输入密码能正常读取。
- 默认导出为加密备份。
- 导入非法 JSON、超大文件、未知记录类型或不允许的媒体 MIME 类型时会被拒绝。

## 备份建议

- 常规备份使用设置页里的加密备份 JSON。
- 明文 JSON 只用于临时迁移或排障，导出后应立即放到受保护的位置。
- 浏览器 IndexedDB 是本地数据，换浏览器、清站点数据或重装系统前必须先导出备份。

## 安全边界

这套部署不等同于完整多用户账号系统。Basic Auth 保护公网入口，本地 AES-GCM 保护浏览器存储里的敏感数据；如果同一浏览器已解锁，当前会话内的前端代码可以读取解密后的数据。因此公网部署时仍要避免加载第三方脚本，并定期更新依赖和部署配置。
