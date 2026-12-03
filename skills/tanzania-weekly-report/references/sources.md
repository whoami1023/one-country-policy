# 坦桑尼亚周报信源矩阵

按六组并行搜索，每组至少 2 个查询。看到同一事件被 2 个以上独立信源确认，才可写成事实；单一信源在正文标注。

## 1. 中方官方与中资企业

- 中国外交部：`site:mfa.gov.cn Tanzania` / `site:mfa.gov.cn 坦桑尼亚`
- 商务部：`site:mofcom.gov.cn 坦桑尼亚`
- 国家发改委：`site:ndrc.gov.cn 坦桑尼亚`
- 驻坦使馆：`site:tz.china-embassy.gov.cn`
- 新华社 / China Daily：`site:chinadaily.com.cn Tanzania` / `site:xinhuanet.com 坦桑尼亚`
- 中资企业协会、商会、企业公告

用途：中方落子、风暴眼中的涉华事件、TAZARA / 矿业 / 能源合作。

## 2. 坦桑本地媒体

- The Citizen：`site:thecitizen.co.tz`
- The Guardian (IPP Media)：`site:ippmedia.co.tz`
- Daily News：`site:dailynews.co.tz`
- TanzaniaInvest：`site:tanzaniainvest.com`
- The Chanzo：`site:thechanzo.com`
- The Respondent：`site:therespondents.co.tz`

用途：项目前线、法规雷达、权力水位、本地舆论。

## 3. 商业、项目与行业媒体

- Reuters：`site:reuters.com Tanzania`
- Mining Weekly：`site:miningweekly.com Tanzania`
- Railway Gazette：`site:railwaygazette.com Tanzania`
- African Mining：`site:africanmining.co.za Tanzania`
- S&P Global、Bloomberg、Financial Times（付费墙标注）
- Tanzania Mining and Investment Conference、Africa Mining Week

用途：项目融资、签约、交付节点、行业口径。

## 4. 第三方力量

- 美国国务院 / 美国驻坦使馆：`site:state.gov Tanzania critical minerals`
- 欧盟 / EIB / Global Gateway：`site:eib.org Tanzania` / `site:ec.europa.eu Tanzania`
- 日本 MOFA / JICA / JETRO：`site:mofa.go.jp Tanzania` / `site:jica.go.jp Tanzania`
- 英国、海湾国家、韩国、印度

用途：第三方棋手；重点看机制、资金、排他条款，而不是一般性表态。

## 5. 法规与议会

- 政府公报：`Tanzania Government Gazette <month year>`
- 议会：`site:parliament.go.tz`
- 律所简报：`site:fbattorneys.co.tz` / `site:amaluitz.com` / `site:ey.com Tanzania tax`
- 监管机构：TRA、TBS、TCRA、PURA、Mining Commission

用途：法规雷达；只写载体、文号、生效日与新增义务，不根据标题推断条文。

## 6. 社会信号（last30days）

调用 `last30days` 技能，带 `--days=7`：

- `Tanzania China`
- `Tazara railway`
- `Tanzania mining`
- 必要时：`Tanzania graphite`、`Tanzania LNG`

只使用能回到原始链接的帖子、评论与引语；社交热度用于判断「舆论事件」，事实必须由前五组确认。

## 常用检索组合

```
Tanzania China <month> <year>
Tanzania TAZARA <month> <year>
Tanzania critical minerals <month> <year>
Tanzania parliament law <month> <year>
Tanzania opposition <month> <year>
US EU Japan Tanzania <month> <year>
```

## 抓取注意

- 正文抽取优先 `<p>` 段落；去掉导航、订阅、cookie、版权等模板文本。
- PDF 用 `pypdf` 或 `pdftotext` 抽取。
- 付费墙（Mining Weekly、FT、Bloomberg）只保存公开摘要，并在 `body` 标注。
- 反爬 403（部分坦桑媒体）可换用站内搜索、Google 缓存或同一事件的第二信源；不要伪造正文。
- 每条记录保留：发布日期、原文 URL、作者/媒体名。

## 优先级

1. 政府 / 公司公告 / 法院文件
2. 主流通讯社与本地大报
3. 行业媒体与律所简报
4. 社交信号
