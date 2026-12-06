import { text, type UtilityArea } from '../types'

export const UTILITIES = {
  hokkaido: text('北海道電力ネットワーク', 'Hokkaido Electric Power Network'),
  tohoku: text('東北電力ネットワーク', 'Tohoku Electric Power Network'),
  kanto: text('東京電力パワーグリッド', 'TEPCO Power Grid'),
  chubu: text('中部電力パワーグリッド', 'Chubu Electric Power Grid'),
  hokuriku: text('北陸電力送配電', 'Hokuriku Electric Power Transmission & Distribution'),
  kansai: text('関西電力送配電', 'Kansai Transmission and Distribution'),
  chugoku: text('中国電力ネットワーク', 'Chugoku Electric Power Transmission & Distribution'),
  shikoku: text('四国電力送配電', 'Shikoku Electric Power Transmission & Distribution'),
  kyushu: text('九州電力送配電', 'Kyushu Electric Power Transmission and Distribution'),
  okinawa: text('沖縄電力', 'Okinawa Electric Power'),
} satisfies Record<UtilityArea, ReturnType<typeof text>>

export const regionalSources = {
  hokkaido: {
    guide: 'https://www.hepco.co.jp/network/con_service/application/supply_inquiry_app.html',
    demand: 'https://hello.hepco.co.jp/map/?v=es',
    generation: 'https://www.hepco.co.jp/network/con_service/public_document/bid_info.html',
  },
  tohoku: {
    guide: 'https://nw.tohoku-epco.co.jp/consignment/system/rule/pdf/rule003.pdf',
    demand: 'https://nw.tohoku-epco.co.jp/danchi/',
    generation: 'https://nw.tohoku-epco.co.jp/consignment/system/announcement/index.html',
  },
  kanto: {
    guide: 'https://www.tepco.co.jp/pg/consignment/workshop/application/consult/index-j.html',
    demand: 'https://www.tepco.co.jp/pg/consignment/zonemap/',
    generation: 'https://www.tepco.co.jp/pg/consignment/system/',
  },
  chubu: {
    guide: 'https://powergrid.chuden.co.jp/goannai/hatsuden_kouri/takuso_kyokyu/takuso_etc/etc_setsuzoku/',
    demand: 'https://powergrid.chuden.co.jp/youchi/',
    generation: 'https://powergrid.chuden.co.jp/goannai/hatsuden_kouri/takuso_kyokyu/rule/map/',
  },
  hokuriku: {
    guide: 'https://www.rikuden.co.jp/nw_soden_overview/setsuzokukaisinagare.html',
    demand: 'https://www.rikuden.co.jp/nw_youchi/',
    generation: 'https://www.rikuden.co.jp/nw_notification/U_154seiyaku.html',
  },
  kansai: {
    guide: 'https://www.kansai-td.co.jp/application/consignment/low-pressure-supply-side.html',
    demand: 'https://www.kansai-td.co.jp/consignment/welcome-zone-map/index.html',
    generation: 'https://www.kansai-td.co.jp/consignment/disclosure/distribution-equipment/index.html',
  },
  chugoku: {
    guide: 'https://www.energia.co.jp/nw/service/supply/service/',
    demand: 'https://www.energia.co.jp/nw/service/supply/zonemap/',
    generation: 'https://www.energia.co.jp/nw/service/retailer/keitou/access/',
  },
  shikoku: {
    guide: 'https://www.yonden.co.jp/nw/consignment_service/flow/',
    demand: 'https://www.yonden.co.jp/nw/industrial_area/',
    generation: 'https://www.yonden.co.jp/nw/line_access/data.html',
  },
  kyushu: {
    guide: 'https://www.kyuden.co.jp/td/application/retail/application.html',
    demand: 'https://www.kyuden.co.jp/td/application/firm-location.html',
    generation: 'https://www.kyuden.co.jp/td/service/wheeling/disclosure.html',
  },
  okinawa: {
    guide: 'https://www.okiden.co.jp/business-support/service/consignment/connection-flow/index.html',
    demand: 'https://www.okiden.co.jp/business-support/service/welcome_zonemap/index.html',
    generation: 'https://www.okiden.co.jp/business-support/service/rule/plan/index.html',
  },
} satisfies Record<UtilityArea, { guide: string; demand: string; generation: string }>

const nationwide = {
  demand: 'https://www.tdgc.jp/areainfo/zonemap/',
  generation: 'https://www.occto.or.jp/institution/access/link/mapping.html',
}
export function utilitySources(region?: UtilityArea) {
  return { regional: region ? regionalSources[region] : undefined, nationwide }
}
