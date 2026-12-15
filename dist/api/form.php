<?php
/* Affisys Services – form mailer (runs on the Hostinger PHP host).
   form_type=enquiry -> support@affisysservices.com
   form_type=cv      -> operations@affisysservices.com (CV attached)
   Returns JSON; main.js redirects to /thank-you/ on success. */

const TO_ENQUIRY = 'support@affisysservices.com';
const TO_CV      = 'operations@affisysservices.com';
const MAX_CV     = 5 * 1024 * 1024;

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');

function reply($code, $msg) { http_response_code($code); echo json_encode(['ok' => $code < 300, 'message' => $msg]); exit; }
function field($k, $max = 2000) {
  $v = isset($_POST[$k]) ? trim((string)$_POST[$k]) : '';
  $v = str_replace(["\r\n", "\r"], "\n", $v);
  return mb_substr($v, 0, $max);
}
function oneline($s) { return trim(preg_replace('/[\r\n]+/', ' ', $s)); }

if ($_SERVER['REQUEST_METHOD'] !== 'POST') reply(405, 'Method not allowed');
if (field('website') !== '') reply(200, 'OK'); // honeypot: bots fill hidden fields

$type  = field('form_type', 20) === 'cv' ? 'cv' : 'enquiry';
$name  = oneline(field('name', 120));
$email = oneline(field('email', 160));
if ($name === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) reply(422, 'Please provide your name and a valid email address.');

$host = preg_replace('/^(www|new)\./', '', strtolower($_SERVER['HTTP_HOST'] ?? 'affisysservices.com'));
$host = preg_replace('/[^a-z0-9.\-]/', '', $host);
$from = 'no-reply@' . $host;

$lines = [];
$skip = ['form_type', 'website'];
foreach ($_POST as $k => $v) {
  if (in_array($k, $skip, true)) continue;
  $val = is_array($v) ? implode(', ', array_map('strval', $v)) : (string)$v;
  $val = trim(mb_substr($val, 0, 4000));
  if ($val === '') continue;
  $label = ucwords(str_replace('_', ' ', preg_replace('/[^a-z_]/i', '', $k)));
  $lines[] = $label . ': ' . $val;
}
$body = implode("\n", $lines) . "\n";

if ($type === 'cv') {
  $to = TO_CV;
  $subject = 'Career application: ' . $name . ' (' . oneline(field('role', 120) ?: 'General application') . ')';
} else {
  $to = TO_ENQUIRY;
  $subject = 'Website enquiry: ' . $name . (field('company') !== '' ? ' – ' . oneline(field('company', 160)) : '');
}

$headers = [
  'From: Affisys Website <' . $from . '>',
  'Reply-To: ' . $name . ' <' . $email . '>',
  'MIME-Version: 1.0',
];

$attach = null;
if ($type === 'cv') {
  $f = $_FILES['cv'] ?? null;
  if (!$f || $f['error'] !== UPLOAD_ERR_OK) reply(422, 'Please attach your CV.');
  if ($f['size'] > MAX_CV) reply(422, 'Your file is larger than 5 MB.');
  $ext = strtolower(pathinfo($f['name'], PATHINFO_EXTENSION));
  if (!in_array($ext, ['pdf', 'docx'], true)) reply(422, 'Please upload a PDF or DOCX file.');
  $attach = ['name' => preg_replace('/[^A-Za-z0-9._-]/', '_', basename($f['name'])), 'data' => file_get_contents($f['tmp_name'])];
}

if ($attach) {
  $b = 'b' . bin2hex(random_bytes(12));
  $headers[] = 'Content-Type: multipart/mixed; boundary="' . $b . '"';
  $msg  = "--$b\r\nContent-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: 8bit\r\n\r\n" . $body . "\r\n";
  $msg .= "--$b\r\nContent-Type: application/octet-stream; name=\"{$attach['name']}\"\r\nContent-Transfer-Encoding: base64\r\nContent-Disposition: attachment; filename=\"{$attach['name']}\"\r\n\r\n";
  $msg .= chunk_split(base64_encode($attach['data'])) . "--$b--\r\n";
} else {
  $headers[] = 'Content-Type: text/plain; charset=UTF-8';
  $msg = $body;
}

$ok = mail($to, '=?UTF-8?B?' . base64_encode($subject) . '?=', $msg, implode("\r\n", $headers), '-f' . $from);
if (!$ok) reply(500, 'Sorry, the message could not be sent.');
reply(200, 'Sent');
