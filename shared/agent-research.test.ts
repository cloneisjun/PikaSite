import { describe, expect, it } from 'vitest'
import { itemFromModel, stripCitations } from './agent-research'

describe('web-search findings', () => {
  it('removes the inline Markdown citations the model adds, keeping the text', () => {
    expect(stripCitations('占用には許可が必要です。([kitaqport.jp](https://kitaqport.jp/a.pdf?utm_source=openai#page=5)) 次に**福岡県**へ。'))
      .toBe('占用には許可が必要です。 次に福岡県へ。')
    expect(stripCitations('See [the port rules](https://example.go.jp/rules).')).toBe('See the port rules.')
  })

  it('turns Markdown source titles into one plain line and drops tracking parameters', () => {
    const finding = itemFromModel('水深は約20 m です。', [
      { url: 'https://kitaqport.jp/jap/bureau/download/r08_gaiyou.pdf?ver=001&utm_source=openai#page=5', title: '# 北九州港の概要\n\n## ■範囲\n\n北九州港は…' },
      { url: 'https://kitaqport.jp/jap/business/documents_list.html?utm_source=openai', title: '' },
    ], 'gpt-6.2-astra')
    expect(finding?.sources).toEqual([
      { url: 'https://kitaqport.jp/jap/bureau/download/r08_gaiyou.pdf?ver=001#page=5', title: '北九州港の概要' },
      { url: 'https://kitaqport.jp/jap/business/documents_list.html', title: 'kitaqport.jp' },
    ])
  })
})
