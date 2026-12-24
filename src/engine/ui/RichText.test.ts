import { describe, it, expect } from 'vitest'
import { renderRichText } from '../core/I18nService'

describe('renderRichText — безопасный парсинг **bold** и `code` без [object Text]', () => {
  it('возвращает корректные DOM-узлы для **bold**, `code` и обычного текста', () => {
    const mockCreateTextNode = (text: string) => ({ nodeType: 3, textContent: text } as unknown as Text)
    const mockCreateElement = (tag: string) =>
      ({
        nodeType: 1,
        tagName: tag.toUpperCase(),
        textContent: '',
      } as unknown as HTMLElement)

    const nodes = renderRichText(
      'Движок **@pravosleva/reactive-engine** и роутер `/about`',
      { createTextNode: mockCreateTextNode, createElement: mockCreateElement }
    )

    expect(nodes).toHaveLength(4)
    expect(nodes[0].textContent).toBe('Движок ')
    expect((nodes[1] as HTMLElement).tagName).toBe('STRONG')
    expect(nodes[1].textContent).toBe('@pravosleva/reactive-engine')
    expect(nodes[2].textContent).toBe(' и роутер ')
    expect((nodes[3] as HTMLElement).tagName).toBe('CODE')
    expect(nodes[3].textContent).toBe('/about')
  })

  it('не интерпретирует сырые HTML-теги (защита от XSS)', () => {
    const mockCreateTextNode = (text: string) => ({ nodeType: 3, textContent: text } as unknown as Text)
    const mockCreateElement = (tag: string) =>
      ({
        nodeType: 1,
        tagName: tag.toUpperCase(),
        textContent: '',
      } as unknown as HTMLElement)

    const nodes = renderRichText('<script>alert(1)</script> **ok**', {
      createTextNode: mockCreateTextNode,
      createElement: mockCreateElement,
    })

    expect(nodes).toHaveLength(2)
    expect(nodes[0].nodeType).toBe(3)
    expect(nodes[0].textContent).toBe('<script>alert(1)</script> ')
    expect((nodes[1] as HTMLElement).tagName).toBe('STRONG')
  })
})
