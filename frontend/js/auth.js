document.addEventListener('DOMContentLoaded', () => {
  const API_BASE = 'http://localhost:3000/api/auth';
  const alertBox = document.getElementById('authAlert');

  function showAlert(message, type = 'error') {
    if (!alertBox) return;
    alertBox.textContent = message;
    alertBox.className = `auth-alert ${type}`;
    alertBox.classList.remove('hidden');
  }

  // Botão "Mostrar / Ocultar" senha
  document.querySelectorAll('.toggle-password-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const input = document.getElementById(btn.dataset.target);
      if (!input) return;
      const isPassword = input.type === 'password';
      input.type = isPassword ? 'text' : 'password';
      btn.textContent = isPassword ? 'Ocultar' : 'Mostrar';
    });
  });

  // Se vier da Home pelo botão "Quero Prestar Serviços" (?tipo=prestador), marca automaticamente
  const urlParams = new URLSearchParams(window.location.search);
  const isPrestadorCheckbox = document.getElementById('isPrestador');
  if (isPrestadorCheckbox && urlParams.get('tipo') === 'prestador') {
    isPrestadorCheckbox.checked = true;
  }

  // =========================================
  // 1. SUBMIT DE LOGIN
  // =========================================
  const loginForm = document.getElementById('loginForm');
  if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = document.getElementById('loginEmail').value.trim();
      const senha = document.getElementById('loginSenha').value;

      if (!email || !senha) {
        showAlert('Preencha seu e-mail e sua senha para entrar.');
        return;
      }

      try {
        const res = await fetch(`${API_BASE}/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, senha })
        });

        const data = await res.json();
        if (!res.ok) {
          showAlert(data.erro || 'E-mail ou senha inválidos.');
          return;
        }

        localStorage.setItem('servece_token', data.token);
        localStorage.setItem('servece_user', JSON.stringify(data.usuario));
        showAlert('Login realizado! Redirecionando...', 'success');

        setTimeout(() => {
          window.location.href = 'servicos.html';
        }, 800);
      } catch {
        // Fallback local enquanto o back-end ainda não está rodando
        localStorage.setItem('servece_token', 'demo_token_servece');
        localStorage.setItem(
          'servece_user',
          JSON.stringify({ nome: email.split('@')[0], email, is_prestador: true })
        );
        showAlert('Entrando em modo de demonstração...', 'success');
        setTimeout(() => {
          window.location.href = 'servicos.html';
        }, 800);
      }
    });
  }

  // =========================================
  // 2. SUBMIT DE CADASTRO
  // =========================================
  const registerForm = document.getElementById('registerForm');
  if (registerForm) {
    registerForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const nome = document.getElementById('regNome').value.trim();
      const email = document.getElementById('regEmail').value.trim();
      const telefone = document.getElementById('regTelefone').value.trim();
      const cidade = document.getElementById('regCidade').value;
      const senha = document.getElementById('regSenha').value;
      const is_prestador = document.getElementById('isPrestador').checked;
      const acceptTerms = document.getElementById('acceptTerms').checked;

      if (!nome || !email || !telefone || !cidade || !senha) {
        showAlert('Preencha todos os campos obrigatórios.');
        return;
      }

      if (senha.length < 6) {
        showAlert('A senha deve ter pelo menos 6 caracteres.');
        return;
      }

      if (!acceptTerms) {
        showAlert('Você precisa concordar com os Termos de Uso.');
        return;
      }

      try {
        const res = await fetch(`${API_BASE}/cadastro`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ nome, email, telefone, cidade, senha, is_prestador })
        });

        const data = await res.json();
        if (!res.ok) {
          showAlert(data.erro || 'Não foi possível concluir o cadastro.');
          return;
        }

        localStorage.setItem('servece_token', data.token);
        localStorage.setItem('servece_user', JSON.stringify(data.usuario));
        showAlert('Conta criada com sucesso! Redirecionando...', 'success');

        setTimeout(() => {
          window.location.href = 'servicos.html';
        }, 900);
      } catch {
        // Fallback local enquanto o back-end ainda não está rodando
        localStorage.setItem('servece_token', 'demo_token_servece');
        localStorage.setItem(
          'servece_user',
          JSON.stringify({ nome, email, telefone, cidade, is_prestador })
        );
        showAlert('Conta criada (modo demonstração)! Redirecionando...', 'success');
        setTimeout(() => {
          window.location.href = 'servicos.html';
        }, 900);
      }
    });
  }
});