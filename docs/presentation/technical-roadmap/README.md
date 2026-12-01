# 物理虚拟实验平台技术总路线图

## 分层技术架构大图（按参考图重绘，推荐）

[透明底矢量 SVG（大字版）](格物实验室_分层技术架构大图_大字版.svg) · [透明底高清 PNG（大字版）](格物实验室_分层技术架构大图_大字版.png)

结构自下而上为工程底座、数据与服务、共享模型与教学决策、仿真呈现与交互、前端应用；右侧单列当前质量和上线状态。技术名称以本仓库依赖、模块和部署配置为准。淡色区域只是架构层容器，画布本身透明。生成脚本为 [generate_layered_map.py](generate_layered_map.py)。

## 简化技术栈逻辑图

[透明底矢量 SVG](格物实验室_技术栈逻辑图.svg) · [透明底高清 PNG](格物实验室_技术栈逻辑图.png)

此版只讲主要技术和调用关系：电脑／手机访问 `apps/web`，React 19、TypeScript 和 Vite 7 组织前端；SVG、Canvas、Konva 与 Three.js、React Three Fiber、Drei 呈现实验；前端依赖 `physics`、`knowledge`、`harness`、`contracts` 四个共享包。浏览器本机数据与尚待部署的 Node.js 教学 API、数据库和可选在线 AI 分开标注。画布透明，文字和线条都是 SVG 矢量元素。生成脚本为 [generate_technology_diagram.py](generate_technology_diagram.py)。

## 思维导图（备选）

[透明底矢量 SVG](格物实验室_产品技术思维导图.svg) · [透明底高清 PNG](格物实验室_产品技术思维导图.png)

中心为格物实验室，六个主枝展开初中实验、高中实验、光光与力力、教学协同、技术底座、数据与部署。圆角子节点列出主要功能和技术；虚线子枝表示学校教学后台仍待部署。文件生成于 [generate_mindmap.py](generate_mindmap.py)，整体无背景矩形，适合浅色学术海报。SVG 可放大及修改文字，PNG 具有透明通道。

## 学术海报流程图（备选）

[透明底矢量 SVG](格物实验室_学术海报技术逻辑图.svg) · [透明底高清 PNG](格物实验室_学术海报技术逻辑图.png)

此版为海报上的主逻辑图，按“用户入口 → 产品功能 → 实验上下文 → 共享能力 → 本机演示／独立教学后台”组织。SVG 的文字、线条和图形保持矢量，可在海报排版软件中继续编辑；画布不绘制背景，适合浅色海报。PNG 保留透明通道，方便预览和直接插入。图中实线表示公开演示路径，虚线表示仍需部署和验收的教学后台路径。生成脚本为 [generate_poster_architecture.py](generate_poster_architecture.py)。

制图流程参考了 *Scientific Agent Skills* 的科学可视化规范；产品事实仍以本仓库代码和文档为依据。方法参考：Kassis, T., Agarwal, V., He, Y., Patel, D., & Brueckner, A. M. (2026). *Scientific Agent Skills: A Library of Procedural Knowledge for Research Agents*. [arXiv:2609.00065](https://doi.org/10.48550/arXiv.2609.00065)。

## 功能清单版

[查看完整高清全景图（PNG）](格物实验室_产品技术全景图.png) · [查看可无限放大的矢量图（SVG）](格物实验室_产品技术全景图.svg)

新版全景图覆盖用户操作闭环、初中与高中功能、光光和力力、教师与学生空间、前端技术栈、五个共用或独立模块、浏览器本机数据、教学后台、数据库与 AI 服务、GitHub Pages 与腾讯云两条发布路径，并逐项列出课堂注册表中的 21 个初中入口和高中目录中的 24 项开放实验。颜色区分已经在公开演示站运行、代码已实现但后台未上线，以及仍需完成的部署验收。

图片生成脚本是 [generate_full_architecture.py](generate_full_architecture.py)，会核对图中的实验清单与仓库目录是否一致。重新生成 SVG 后，可在项目根目录使用 `sharp` 导出 PNG。

## 旧版简图

[查看高清图片](技术总路线图.png) · [下载可编辑 PowerPoint](output/技术总路线图_可编辑_v2.pptx)

这张图分为两条线：

1. **产品运行链**：学生与教师在电脑或手机打开 `apps/web`；前端使用 `packages/physics` 的纯物理结果展示二维／三维装置、图表和读数。`packages/knowledge` 提供课程与生活案例，`packages/harness` 提供光光、力力的本地实验提示；`packages/contracts` 统一前后端数据约定。需要身份、班级、任务、报告和助手服务时，网页调用 `apps/api`，后台使用独立数据存储。
2. **工程交付链**：本地功能与自动检查已有记录；教师审阅、真实手机与 GPU 操作、独立服务器启动、子域名联调和试点反馈仍属于后续验收。Stage44 已在腾讯云完成上传、依赖安装、网页构建和停用的服务模板；最后可核查记录尚不能证明物理服务已启动或子域名可公开访问。

技术栈与目录依据：[代码架构](../../CODE_ARCHITECTURE.md)、[前端依赖](../../../apps/web/package.json)、[后端依赖](../../../apps/api/package.json)。状态依据：[开发状态](../../DEVELOPMENT_STATUS.md)、[Stage44 服务器记录](../../backend/ACCEPTANCE_STAGE_44.md)。这是一张技术路线总览，箭头表示主要依赖和数据流，不表示所有模块之间只有这一条调用路径。
