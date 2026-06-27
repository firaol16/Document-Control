const fs = require('fs');
const data = fs.readFileSync('C:/Users/hp/.gemini/antigravity/brain/a93167d5-7695-489e-be07-822124ff38ec/.system_generated/logs/transcript.jsonl', 'utf8');
const lines = data.split('\n');
const results = [];
for (const line of lines) {
  if (line.includes('USER_INPUT')) {
    try {
      const obj = JSON.parse(line);
      if (obj.type === 'USER_INPUT') {
        results.push(obj.content);
      }
    } catch(e) {}
  }
}
fs.writeFileSync('extracted.txt', results.join('\n\n---\n\n'), 'utf8');
