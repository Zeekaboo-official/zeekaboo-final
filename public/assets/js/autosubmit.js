// Sends the customer on to the payment gateway
document.addEventListener('DOMContentLoaded', function () {
  var f = document.getElementById('autosubmit');
  if (f) setTimeout(function () { f.submit(); }, 300);
});
