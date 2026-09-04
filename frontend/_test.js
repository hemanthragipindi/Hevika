const http = require('http');

http.get('http://127.0.0.1:8000/api/v1/admin/withdrawals', (res) => {
  let data = '';
  console.log('STATUS:', res.statusCode);
  res.on('data', (chunk) => { data += chunk; });
  res.on('end', () => { console.log('BODY:', data); });
}).on('error', (err) => {
  console.log('Error:', err.message);
});
