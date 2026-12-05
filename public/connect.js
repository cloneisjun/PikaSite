const form = document.getElementById('connection')
const field = document.getElementById('key')
const status = document.getElementById('status')
const submit = document.getElementById('submit')
form.addEventListener('submit', async event => {
  event.preventDefault()
  submit.disabled = true
  status.textContent = '연결을 확인하고 있습니다…'
  try {
    const response = await fetch('/api/connect', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key: field.value.trim() }) })
    field.value = ''
    const data = await response.json()
    if (!response.ok) throw new Error(data.error || '연결하지 못했습니다.')
    form.hidden = true
    status.textContent = '연결됐습니다. Pika가 실제 AI 응답과 웹 검색을 사용할 수 있습니다.'
    document.getElementById('continue').hidden = false
  } catch (error) { field.value = ''; status.textContent = error.message }
  finally { submit.disabled = false }
})
