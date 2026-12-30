// The look of the alert emails: right heading and number for every alert, and nothing a name could break
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { alertContent, emailHtml } from '../worker/email.ts'

test('every alert splits into a heading and a complaint number', () => {
  for (const [title, heading] of [
    ['New complaint WC-ABCD1234', 'New complaint'], ['Critical complaint WC-ABCD1234', 'Critical complaint'],
    ['New message on WC-ABCD1234', 'New message'], ['Update on WC-ABCD1234', 'Update'], ['Escalated: WC-ABCD1234', 'Escalated'],
    ['WC-ABCD1234 needs your approval to close', 'Needs your approval to close'], ['WC-ABCD1234 sent to you by HR', 'Sent to you by HR'],
    ['WC-ABCD1234: Sam Lee closed it', 'Sam Lee closed it'], ['Case WC-ABCD1234 assigned to you', 'Case assigned to you'],
    ['Complaint WC-ABCD1234 reopened', 'Complaint reopened'],
  ]) {
    const a = alertContent(title, 'https://x.example/cases/1')
    assert.equal(a.heading, heading)
    assert.equal(a.reference, 'WC-ABCD1234')
  }
})

test('names cannot add HTML to an email', () => {
  const html = emailHtml(alertContent('WC-ABCD1234: <img src=x> closed it', 'https://x.example'), 'https://x.example')
  assert.ok(!html.includes('<img src=x>'))
})
