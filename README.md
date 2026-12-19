# 勇士部落运营后台

供运营和客服人员配置赛事场次、审核报名、维护商品并跟进售后处理的 Web 管理端。

## 项目简介

运营人员可以从赛事类型进入具体赛事，维护项目、日期、组别和报名须知，再通过报名列表查询并导出参赛信息。活动报名与赛事报名分别管理，方便核对不同场次的参与名单。

商城工作台覆盖商品分类、规格、物流、订单和支付记录。会员、积分、权益、推广及工单页面共用后台的角色权限和动态菜单。业务数据由后端提供，发布后的内容可在小程序查看。

## 技术栈

- 基于 RuoYi-Vue3，使用 Vue 3.5、JavaScript、Vite 6 和 Sass。
- Vue Router 4 管理路由，Pinia 维护用户状态和权限，Axios 统一处理 API 请求。
- Element Plus 提供表格、表单和弹窗，ECharts 用于数据展示，VueQuill 用于富文本编辑。

## 关联仓库

| 项目 | 说明 | GitHub |
| --- | --- | --- |
| warrior-tribe-backend | 后端服务 | [warrior-tribe-backend](https://github.com/jiangyi3265/warrior-tribe-backend) |
| warrior-tribe-admin | 管理后台 | [warrior-tribe-admin](https://github.com/jiangyi3265/warrior-tribe-admin) |
| warrior-tribe-app | 用户端 | [warrior-tribe-app](https://github.com/jiangyi3265/warrior-tribe-app) |

## 快速启动

使用 Node.js 22 或 24 和 npm。先启动后端并配置可用的管理员账号。

1. 首次克隆后复制 `config/development.env.example` 为根目录的 `.env.development`。文件中提供页面标题、开发模式及 `/dev-api` 接口前缀。
2. 在仓库根目录运行以下命令。

```bash
npm ci
npm run dev
```

3. 打开 `http://localhost:8090`。Vite 将 `/dev-api` 请求转发到 `http://localhost:8085` 并去掉前缀。后端地址不同时，修改 `vite.config.js` 的 `baseUrl`。

如果页面能打开但没有业务菜单，请确认已导入后端的 `03-menu.sql`，并检查当前角色的菜单权限。登录页仅可记住用户名，密码可由浏览器的密码管理器保存。

### 构建与预览

生产构建读取 `.env.production`。按部署环境设置 `VITE_APP_TITLE`、`VITE_APP_ENV=production` 以及 `VITE_APP_BASE_API`。若使用 `/prod-api`，Web 服务器需将该前缀转发到后端。客户端变量只填写可公开的值。

```bash
npm run build:prod
npm run preview
```

生产文件输出到 `dist/`。预发布构建使用 `npm run build:stage`，对应 `.env.staging`。预览服务用于检查构建页面，接口仍需能访问对应的代理服务。

## 项目结构

| 路径 | 用途 |
| --- | --- |
| `src/views/warrior/` | 赛事、活动、订单、会员、推广、客服等业务页面 |
| `src/api/warrior/` | 与业务页面对应的接口调用 |
| `src/views/system/` | 用户、角色、菜单等系统管理页面 |
| `src/router/`、`src/permission.js` | 路由定义、登录校验及导航处理 |
| `src/store/modules/` | 用户信息、权限、标签栏等状态 |
| `src/components/`、`src/utils/` | 富文本、媒体上传、请求封装及公共组件 |
| `vite/` | 自动导入、SVG 图标和构建插件 |

## 简历描述示例

基于 Vue 3 和 Element Plus 开发赛事运营后台，完成多日期场次配置、报名名单管理和订单售后页面。结合 Pinia、动态路由及后端菜单权限，为运营、客服等角色提供相应的操作入口。
