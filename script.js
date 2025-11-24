document.addEventListener('DOMContentLoaded', () => {
    const API_VERSION = "14.15.1"; // É bom manter a versão da API atualizada
    const CHAMPION_IMG_URL = (id) => `https://ddragon.leagueoflegends.com/cdn/img/champion/loading/${id}_0.jpg`;
    const CHAMPION_SPLASH_URL = (id) => `https://ddragon.leagueoflegends.com/cdn/img/champion/splash/${id}_0.jpg`;
    const ITEM_IMG_URL = (id) => `https://ddragon.leagueoflegends.com/cdn/${API_VERSION}/img/item/${id}.png`;

    const cardContainer = document.getElementById('card-container');
    const loader = document.getElementById('loader');
    const modal = document.getElementById('champion-modal');
    const closeButton = document.querySelector('.close-button');
    const searchInput = document.getElementById('campo-pesquisa');
    const laneFilters = document.querySelector('.lane-filters');
    const classFiltersContainer = document.getElementById('class-filters');
    const sortSelect = document.getElementById('sort-select');
    const backToTopButton = document.getElementById('back-to-top');

    let allChampions = [];
    let allItems = {};
    let activeLaneFilter = 'Todos';
    let activeClassFilter = 'Todos';

    // --- CARREGAMENTO E RENDERIZAÇÃO INICIAL ---
    async function fetchAllData() {
        try {
            const [championsResponse, itemsResponse] = await Promise.all([
                fetch('./data.json'),
                fetch(`https://ddragon.leagueoflegends.com/cdn/${API_VERSION}/data/pt_BR/item.json`)
            ]);

            if (!championsResponse.ok) {
                throw new Error(`HTTP error! status: ${championsResponse.status}`);
            }
            allChampions = await championsResponse.json();

            if (itemsResponse.ok) {
                const itemData = await itemsResponse.json();
                allItems = itemData.data;
            } else {
                console.warn("Não foi possível carregar os dados dos itens. Os tooltips não funcionarão.");
            }
            
            populateClassFilters();
            renderChampions();
            setupInitialChampionFromURL();

        } catch (error) {
            console.error("Erro ao carregar os dados:", error);
            cardContainer.innerHTML = "<p>Não foi possível carregar os campeões. Tente novamente mais tarde.</p>";
        } finally {
            loader.style.display = 'none';
        }
    }

    function renderChampions() {
        cardContainer.innerHTML = '';
        const searchTerm = searchInput.value.toLowerCase();
        const sortOrder = sortSelect.value;

        let filteredChampions = allChampions.filter(champion => {
            const matchesLane = activeLaneFilter === 'Todos' || champion.lanes.includes(activeLaneFilter);
            const matchesClass = activeClassFilter === 'Todos' || champion.classes.includes(activeClassFilter);
            const matchesSearch = champion.nome.toLowerCase().includes(searchTerm);
            return matchesLane && matchesClass && matchesSearch;
        });

        filteredChampions.sort((a, b) => {
            if (sortOrder === 'az') {
                return a.nome.localeCompare(b.nome);
            } else { // 'za'
                return b.nome.localeCompare(a.nome);
            }
        });
        
        // Adiciona um delay para a animação de entrada
        filteredChampions.forEach((champion, index) => {
            const card = document.createElement('div');
            card.className = 'card';
            card.style.animationDelay = `${index * 0.03}s`;
            card.innerHTML = `
                <div class="card-img-wrapper">
                    <img src="${CHAMPION_IMG_URL(champion.id_imagem)}" alt="${champion.nome}">
                </div>
                <div class="card-info">
                    <h2>${champion.nome}</h2>
                </div>
            `;
            card.addEventListener('click', () => openModal(champion));
            cardContainer.appendChild(card);
        });
    }

    // --- MODAL ---
    function openModal(champion) {
        document.getElementById('modal-name').textContent = champion.nome;
        document.getElementById('modal-title').textContent = champion.titulo;
        document.getElementById('modal-desc').textContent = champion.descricao;
        
        const modalHero = document.getElementById('modal-hero');
        modalHero.style.backgroundImage = `url(${CHAMPION_SPLASH_URL(champion.id_imagem)})`;
        modalHero.style.animation = 'none'; // Reseta a animação
        setTimeout(() => { modalHero.style.animation = 'kenburns 20s ease-out forwards'; }, 10);


        // Lanes e Classes
        const lanesContainer = document.getElementById('modal-lanes');
        lanesContainer.innerHTML = champion.lanes.map(lane => `<span class="tag-badge lane-badge">${lane}</span>`).join('');

        const classesContainer = document.getElementById('modal-classes');
        classesContainer.innerHTML = champion.classes.map(cls => `<span class="tag-badge class-${cls.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")}">${cls}</span>`).join('');

        // Build de Itens
        const buildContainer = document.getElementById('modal-build');
        buildContainer.innerHTML = champion.build.map(itemId => {
            const itemName = allItems[itemId] ? allItems[itemId].name : "Item desconhecido";
            return `
                <div class="item-wrapper" data-tooltip="${itemName}">
                    <img src="${ITEM_IMG_URL(itemId)}" alt="${itemName}" class="item-icon">
                </div>`;
        }).join('');

        modal.style.display = 'flex';
        document.body.style.overflow = 'hidden';
        
        // Atualiza a URL
        history.pushState(null, '', `#${champion.nome}`);
    }

    function closeModal() {
        modal.style.display = 'none';
        document.body.style.overflow = 'auto';
        // Limpa o hash da URL
        history.pushState(null, '', window.location.pathname + window.location.search);
    }

    // --- FILTROS E ORDENAÇÃO ---
    function populateClassFilters() {
        const allClasses = [...new Set(allChampions.flatMap(c => c.classes))].sort();
        classFiltersContainer.innerHTML = '<button data-class="Todos" class="active">Todas</button>';
        allClasses.forEach(cls => {
            const btn = document.createElement('button');
            btn.dataset.class = cls;
            btn.textContent = cls;
            classFiltersContainer.appendChild(btn);
        });

        classFiltersContainer.addEventListener('click', (e) => {
            if (e.target.tagName === 'BUTTON') {
                activeClassFilter = e.target.dataset.class;
                classFiltersContainer.querySelector('.active').classList.remove('active');
                e.target.classList.add('active');
                renderChampions();
            }
        });
    }

    laneFilters.addEventListener('click', (e) => {
        const button = e.target.closest('button');
        if (button) {
            activeLaneFilter = button.dataset.lane;
            laneFilters.querySelector('.active').classList.remove('active');
            button.classList.add('active');
            renderChampions();
        }
    });

    searchInput.addEventListener('input', renderChampions);
    sortSelect.addEventListener('change', renderChampions);

    // --- MELHORIAS DE UX ---
    // Botão "Voltar ao Topo"
    window.onscroll = function() {
        if (document.body.scrollTop > 100 || document.documentElement.scrollTop > 100) {
            backToTopButton.style.display = "block";
        } else {
            backToTopButton.style.display = "none";
        }
    };
    backToTopButton.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    // Fechar modal com Esc ou clique fora
    closeButton.addEventListener('click', closeModal);
    window.addEventListener('click', (event) => {
        if (event.target === modal) {
            closeModal();
        }
    });
    window.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && modal.style.display === 'flex') {
            closeModal();
        }
    });

    // Lidar com botões de avançar/voltar do navegador
    window.addEventListener('popstate', () => {
        setupInitialChampionFromURL();
    });
    
    function setupInitialChampionFromURL() {
        const championNameFromHash = decodeURIComponent(window.location.hash.substring(1));
        if (championNameFromHash) {
            const champion = allChampions.find(c => c.nome === championNameFromHash);
            if (champion) {
                openModal(champion);
            }
        } else {
            closeModal();
        }
    }

    // --- INICIALIZAÇÃO ---
    fetchAllData();
});