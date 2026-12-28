import pages from '../src/features/analyze-page/api/pages.json'
import { test, expect } from '@playwright/test'
import sharp from 'sharp'

test('재시도 후 수정값 유지, 넘침 차단, 원본 크기 저장', async ({ page }, info) => {
  await page.goto('/')
  const input = page.getByLabel('말풍선 1 번역')
  await input.fill('Look up!')
  await page.getByRole('button', { name: '2번 재시도' }).click()
  await expect(page.getByText('3 / 3 완료')).toBeVisible()
  await expect(input).toHaveValue('Look up!')
  const save = page.getByRole('button', { name: 'PNG 저장' })
  await input.fill('W'.repeat(500))
  await expect(save).toBeDisabled()
  await expect(page.locator('article').getByRole('alert')).toContainText('말풍선 1')
  await input.fill('Look up!')
  const download = page.waitForEvent('download')
  await save.click()
  const file = info.outputPath('translation.png')
  await (await download).saveAs(file)
  expect(await sharp(file).metadata()).toMatchObject({ width:800, height:1200, format:'png' })
})

test('모바일에서 가로 스크롤 없이 검수', async ({ page }) => {
  await page.setViewportSize({ width:375, height:812 })
  await page.goto('/')
  await expect(page.getByRole('button', { name:'PNG 저장' })).toBeEnabled()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375)
})

test('공백 번역 저장 차단', async ({page}) => {
  await page.goto('/')
  await page.getByLabel('말풍선 1 번역').fill('  \n ')
  await expect(page.getByRole('button',{name:'PNG 저장'})).toBeDisabled()
  await expect(page.locator('article [role=alert]')).toContainText('번역을 입력')
})

test('전송 취소 및 재분석 실패 후 추가 전송 없이 복원', async ({page}) => {
  let calls = 0
  const sent: (string | undefined)[] = []
  await page.route('**/api/analyze', route => {
    sent.push(route.request().headers()['x-confirm-image'])
    return ++calls === 1 ? route.fulfill({json:pages[1]}) : route.fulfill({status:502})
  })
  await page.goto('/')
  await page.getByText('데모 · 실제 AI로 전환').click()
  const send = page.getByText('1번 원본을 OpenAI로 전송해 분석')
  page.once('dialog', dialog => dialog.dismiss())
  await send.click()
  await expect(send).toBeEnabled()
  expect(calls).toBe(0)
  page.on('dialog', dialog => dialog.accept())
  await send.click()
  const input = page.getByLabel('말풍선 1 번역')
  await input.fill('Keep me')
  await send.click()
  const restore = page.getByText('이전 번역 복원')
  await expect(restore).toBeVisible()
  const save = page.getByRole('button',{name:'PNG 저장'})
  await expect(save).toBeDisabled()
  await restore.click()
  await expect(input).toHaveValue('Keep me')
  await expect(save).toBeEnabled()
  expect(calls).toBe(2)
  // The job key is 'live-1'; the request must still name the sample itself.
  expect(sent).toEqual(['1', '1'])
})
