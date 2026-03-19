// Quick test — run with: node test_groq.js YOUR_GROQ_KEY
const key = process.argv[2];
if (!key) { console.error('Usage: node test_groq.js YOUR_GROQ_KEY'); process.exit(1); }

async function test() {
  console.log('Testing Groq connectivity...');
  try {
    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages: [{ role: 'user', content: 'Reply with the single word: ok' }],
        max_tokens: 10,
      }),
    });
    const text = await res.text();
    if (!res.ok) {
      console.error(`❌ HTTP ${res.status}:`, text);
    } else {
      const d = JSON.parse(text);
      console.log('✅ Groq works! Response:', d.choices[0].message.content);
    }
  } catch (err) {
    console.error('❌ fetch failed:', err.message);
    console.error('   Cause:', err.cause?.message ?? '(no cause)');
    console.error('   Code: ', err.cause?.code  ?? '(no code)');
  }
}
test();
