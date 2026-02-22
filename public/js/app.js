document.addEventListener('DOMContentLoaded', function() {
  // Auto-dismiss alerts after 5 seconds
  document.querySelectorAll('.alert').forEach(function(alert) {
    setTimeout(function() {
      alert.style.transition = 'opacity 0.3s';
      alert.style.opacity = '0';
      setTimeout(function() { alert.remove(); }, 300);
    }, 5000);
  });

  // Mobile hamburger menu toggle
  var menuToggle = document.querySelector('.menu-toggle');
  var sidebar = document.querySelector('.sidebar');
  var backdrop = document.querySelector('.sidebar-backdrop');

  if (menuToggle && sidebar) {
    menuToggle.addEventListener('click', function() {
      sidebar.classList.toggle('open');
      if (backdrop) backdrop.classList.toggle('show');
    });
    if (backdrop) {
      backdrop.addEventListener('click', function() {
        sidebar.classList.remove('open');
        backdrop.classList.remove('show');
      });
    }
  }

  // Form validation feedback
  document.querySelectorAll('form').forEach(function(form) {
    form.addEventListener('submit', function(e) {
      form.classList.add('was-validated');
      if (!form.checkValidity()) {
        e.preventDefault();
        return;
      }
      // Loading spinner on submit button
      var btn = form.querySelector('button[type="submit"]');
      if (btn && !btn.disabled) {
        btn.disabled = true;
        btn.dataset.originalText = btn.innerHTML;
        btn.innerHTML = '<span class="spinner"></span> ' + btn.textContent.trim();
      }
    });
  });
});
