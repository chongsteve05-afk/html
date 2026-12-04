(function () {
  const button = $('#aboutBtn');
  if (!button) return;

  button.onclick = () => {
    let html = '<h3 style="margin-top:0">About Found U</h3>';
    html += '<img class="big" src="campus-bg.jpg" alt="Batangas State University campus entrance">';
    html += '<p>Found U is the campus lost-and-found for Batangas State University. '
          + 'Students can report lost or found items, browse reports, and send claim requests with proof of ownership.</p>';
    html += '<p class="small left">Finders earn credit points for verified reports and returned items, '
          + 'and can request a Certificate of Recognition once they reach the milestone. '
          + 'An administrator reviews reports, claims and certificate requests.</p>';
    $('#modalBody').innerHTML = html;
    $('#modal').showModal();
  };
})();