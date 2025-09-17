$(document).ready(function() {
    'use strict';
    const $window = $(window);
    const $document = $(document);
    const $body = $('body');
    let flowerData = [];
    let categories = [];
    let currentSearchResults = [];
    let originalSearchResults = [];
    let currentPage = 1;
    let itemsPerPage = 9;
    let currentPriceRange = 'all';
    
    init();
    
    function init() {
        initSmoothScroll();
        initNavbar();
        initSearch();
        initAnimations();
        initNewsletter();
        initFloatingSocial();
        initProductFilters();
        initCart();
        initLazyLoading();
        initBackToTop();
        initFlowerData();
        initProducts();
    }

    function initFlowerData() {
        fetchFlowerData().then(flowers => {
            loadFlowerCategories();
            loadBestSellers();
        }).catch(error => {
            loadBestSellers();
        });
    }
    
    function loadFlowerCategories() {
        fetchFlowerData().then(flowers => {
            const categories = getUniqueCategories(flowers);
            displayCategories(categories);
        }).catch(error => {
            displayCategories([]);
        });
    }
    
    function getUniqueCategories(flowers) {
        const categoryMap = new Map();
        
        flowers.forEach(flower => {
            if (flower.categoryName && !categoryMap.has(flower.categoryName)) {
                categoryMap.set(flower.categoryName, {
                    name: flower.categoryName,
                    image: flower.images[0] || 'img/default-category.jpg'
                });
            }
        });
        
        return Array.from(categoryMap.values()).slice(0, 6);
    }
    
    function displayCategories(categories) {
        const grid = $('#categoriesGrid');
        grid.empty();
        
        if (categories.length === 0) {
            grid.html('<div class="col-12 text-center"><p>Không có danh mục nào</p></div>');
            return;
        }
        
        categories.forEach(category => {
            const categoryHtml = `
                <div class="category-item" data-category="${category.name}">
                    <img src="${category.image}" alt="${category.name}" class="category-image">
                    <div class="category-name">${category.name}</div>
                </div>
            `;
            grid.append(categoryHtml);
        });
        
        // Bind click events cho categories
        grid.on('click', '.category-item', function() {
            const categoryName = $(this).data('category');
            searchFlowers(categoryName);
        });
    }
    
    function initSmoothScroll() {
        $('a[href^="#"]').on('click', function(e) {
            e.preventDefault();
            
            const target = $(this.getAttribute('href'));
            if (target.length) {
                $('html, body').animate({
                    scrollTop: target.offset().top - 80
                }, 800, 'easeInOutQuart');
            }
        });
    }
    
    function initNavbar() {
        const $navbar = $('.navbar');
        const $navToggler = $('.navbar-toggler');
        const $navCollapse = $('.navbar-collapse');
        
        $window.on('scroll', function() {
            if ($window.scrollTop() > 100) {
                $navbar.addClass('navbar-scrolled');
            } else {
                $navbar.removeClass('navbar-scrolled');
            }
        });
        
        $('.nav-link').on('click', function() {
            if ($navCollapse.hasClass('show')) {
                $navToggler.click();
            }
        });
        
        $('.nav-link').on('click', function() {
            $('.nav-link').removeClass('active');
            $(this).addClass('active');
        });
    }
    
    function initSearch() {
        const $searchInput = $('#searchInput');
        const $searchBtn = $('#searchBtn');
        const $searchCategoryLabel = $('#searchCategoryLabel');
        const $categoryDropdown = $('.search-section__category-dropdown');
        const $categoryDropdownMenu = $('#categoryDropdownMenu');
        
        loadSearchCategories();
        
        window.selectedSearchCategory = 'all';
        $('.search-section__dropdown-item[data-category="all"]').addClass('active');
        $searchCategoryLabel.on('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            toggleCategoryDropdown();
        });
        
        $(document).on('click', function(e) {
            if (!$(e.target).closest('.search-section__category-dropdown').length) {
                closeCategoryDropdown();
            }
        });
        
        $searchBtn.on('click', function(e) {
            e.preventDefault();
            performSearch($searchInput.val());
        });
        
        $searchInput.on('keypress', function(e) {
            if (e.which === 13) {
                e.preventDefault();
                performSearch($(this).val());
            }
        });
        
        $searchInput.on('input', function() {
            const query = $(this).val();
            if (query.length === 0) {
                clearSearchResults();
            }
        });
    }
    
    function loadSearchCategories() {
        fetchFlowerData().then(flowers => {
            const categories = getUniqueCategories(flowers);
            const $dropdownMenu = $('#categoryDropdownMenu');
            
            $dropdownMenu.find('.search-section__dropdown-item:not([data-category="all"])').remove();
            
            categories.forEach(category => {
                const categoryHtml = `
                    <div class="dropdown-item" data-category="${category.name}">
                        ${category.name}
                    </div>
                `;
                $dropdownMenu.append(categoryHtml);
            });
            
            $dropdownMenu.off('click', '.dropdown-item').on('click', '.dropdown-item', function(e) {
                e.stopPropagation();
                const category = $(this).data('category');
                selectCategory(category, $(this).text());
            });
            
        }).catch(error => {
            console.error('Error loading search categories:', error);
        });
    }
    
    function toggleCategoryDropdown() {
        const $dropdown = $('.search-section__category-dropdown');
        const $menu = $('#categoryDropdownMenu');
        
        $dropdown.toggleClass('search-section__category-dropdown--active');
        $menu.toggleClass('search-section__dropdown-menu--show');
    }
    
    function closeCategoryDropdown() {
        const $dropdown = $('.search-section__category-dropdown');
        const $menu = $('#categoryDropdownMenu');
        
        $dropdown.removeClass('search-section__category-dropdown--active');
        $menu.removeClass('search-section__dropdown-menu--show');
    }
    
    function selectCategory(category, categoryName) {
        const $label = $('#searchCategoryLabel');
        const $dropdownItems = $('.search-section__dropdown-item');
        
        $label.text(categoryName);
        
        $dropdownItems.removeClass('active');
        $(`.search-section__dropdown-item[data-category="${category}"]`).addClass('active');
        
        closeCategoryDropdown();
        
        window.selectedSearchCategory = category;
        
        if (category === 'all') {
            clearSearchResults();
        } else {
            searchByCategory(category, categoryName);
        }
    }
    
    function searchByCategory(category, categoryName) {
        if (!flowerData) {
            return;
        }
        
        const filteredResults = flowerData.filter(flower => 
            flower.categoryName === category
        );
        
        if (filteredResults.length > 0) {
            originalSearchResults = filteredResults;
            currentSearchResults = filteredResults;
            currentPage = 1;
            
            hideMainSections();
            
            showSearchResultsSection(`Danh mục: ${categoryName}`, filteredResults);
        }
    }
    
    function performSearch(query) {
        if (query.trim()) {
            searchFlowers(query).then(results => {
                showSearchResults(query, results);
            });
        }
    }
    
    
    function showSearchResults(query, results) {
        if (results && results.length > 0) {
            originalSearchResults = results;
            currentSearchResults = results;
            currentPage = 1;
            
            hideMainSections();
            
            showSearchResultsSection(query, results);
        }
    }

    function hideMainSections() {
        $('.banner-section').hide();
        $('#categoriesSection').hide();
        $('#birthdaySection').hide();
        $('#openingSection').hide();
        $('#condolenceSection').hide();
    }

    function showMainSections() {
        $('.banner-section').show();
        $('#categoriesSection').show();
        $('#birthdaySection').show();
        $('#openingSection').show();
        $('#condolenceSection').show();
    }

    function showSearchResultsSection(query, results) {
        const $searchSection = $('#searchResultsSection');
        const $searchTitle = $('#searchResultsTitle');
        const $searchGrid = $('#searchResultsGrid');
        
        $searchTitle.text(`Kết quả tìm kiếm cho "${query}" (${results.length} sản phẩm)`);
        
        currentPriceRange = 'all';
        $('.search-results__price-filter-btn').removeClass('active');
        $('.search-results__price-filter-btn[data-price-range="all"]').addClass('active');
        
        displaySearchResultsPage();
        
        displayPagination();
        
        initPriceFilter();
        
        $searchSection.show();
        
        $('html, body').animate({
            scrollTop: $searchSection.offset().top - 100
        }, 500);
    }
    
    function initPriceFilter() {
        $('.search-results__price-filter-btn').off('click').on('click', function() {
            const priceRange = $(this).data('price-range');
            
            $('.search-results__price-filter-btn').removeClass('active');
            $(this).addClass('active');
            
            filterByPriceRange(priceRange);
        });
    }
    
    function filterByPriceRange(priceRange) {
        currentPriceRange = priceRange;
        currentPage = 1;
        
        let filteredResults = originalSearchResults;
        
        if (priceRange !== 'all') {
            filteredResults = originalSearchResults.filter(product => {
                const price = product.price;
                
                switch(priceRange) {
                    case '300k-500k':
                        return price >= 300000 && price < 500000;
                    case '500k-800k':
                        return price >= 500000 && price < 800000;
                    case '800k-1Tr2':
                        return price >= 800000 && price < 1200000;
                    case '1Tr2-2Tr':
                        return price >= 1200000 && price < 2000000;
                    case 'above-2Tr':
                        return price >= 2000000;
                    default:
                        return true;
                }
            });
        }
        
        currentSearchResults = filteredResults;
        
        displaySearchResultsPage();
        displayPagination();
        
        const originalQuery = $('#searchResultsTitle').text().split(' (')[0];
        $('#searchResultsTitle').text(`${originalQuery} (${filteredResults.length} sản phẩm)`);
    }
    
    function displaySearchResultsPage() {
        const $searchGrid = $('#searchResultsGrid');
        const startIndex = (currentPage - 1) * itemsPerPage;
        const endIndex = startIndex + itemsPerPage;
        const pageResults = currentSearchResults.slice(startIndex, endIndex);
        
        $searchGrid.empty();
        
        pageResults.forEach(product => {
            const productHtml = `
                <div class="search-results__product-card" data-product-id="${product.id}">
                    <img src="${product.image}" alt="${product.name}" class="search-results__product-card-image">
                    <div class="search-results__product-card-info">
                        <div class="search-results__product-card-code">Mã SP: ${product.id}</div>
                        <div class="search-results__product-card-name">${product.name}</div>
                        <div class="search-results__product-card-price">${formatPrice(product.price)}₫</div>
                        <div class="search-results__product-card-description">${product.description || product.shortDescription || ''}</div>
                        <button class="search-results__product-card-add-btn" 
                                data-product-id="${product.id}" 
                                data-product-name="${product.name}" 
                                data-product-price="${product.price}">
                            Thêm vào giỏ
                        </button>
                    </div>
                </div>
            `;
            $searchGrid.append(productHtml);
        });
        
    }
    
    function displayPagination() {
        const totalItems = currentSearchResults.length;
        const totalPages = Math.ceil(totalItems / itemsPerPage);
        const startItem = (currentPage - 1) * itemsPerPage + 1;
        const endItem = Math.min(currentPage * itemsPerPage, totalItems);
        
        const $paginationInfo = $('#paginationInfo');
        $paginationInfo.html(`
            Hiển thị <span class="results-count">${startItem}-${endItem}</span> 
            trong tổng số <span class="results-count">${totalItems}</span> sản phẩm
        `);
        
        const $paginationControls = $('#paginationControls');
        $paginationControls.empty();
        
        const prevBtn = `
            <button class="search-results__pagination-btn search-results__pagination-btn--prev" ${currentPage === 1 ? 'disabled' : ''}>
                <i class="fas fa-chevron-left"></i> Trước
            </button>
        `;
        $paginationControls.append(prevBtn);
        
        const $numbersContainer = $('<div class="search-results__pagination-numbers"></div>');
        
        let startPage = Math.max(1, currentPage - 2);
        let endPage = Math.min(totalPages, currentPage + 2);
        
        if (endPage - startPage < 4) {
            if (startPage === 1) {
                endPage = Math.min(totalPages, startPage + 4);
        } else {
                startPage = Math.max(1, endPage - 4);
            }
        }
        
        if (startPage > 1) {
            $numbersContainer.append(`<button class="search-results__pagination-btn" data-page="1">1</button>`);
            if (startPage > 2) {
                $numbersContainer.append(`<span class="search-results__pagination-ellipsis">...</span>`);
            }
        }
        
        for (let i = startPage; i <= endPage; i++) {
            const activeClass = i === currentPage ? 'active' : '';
            $numbersContainer.append(`<button class="search-results__pagination-btn ${activeClass}" data-page="${i}">${i}</button>`);
        }
        
        if (endPage < totalPages) {
            if (endPage < totalPages - 1) {
                $numbersContainer.append(`<span class="search-results__pagination-ellipsis">...</span>`);
            }
            $numbersContainer.append(`<button class="search-results__pagination-btn" data-page="${totalPages}">${totalPages}</button>`);
        }
        
        $paginationControls.append($numbersContainer);
        
        const nextBtn = `
            <button class="search-results__pagination-btn search-results__pagination-btn--next" ${currentPage === totalPages ? 'disabled' : ''}>
                Sau <i class="fas fa-chevron-right"></i>
            </button>
        `;
        $paginationControls.append(nextBtn);
        
        $paginationControls.off('click', '.search-results__pagination-btn').on('click', '.search-results__pagination-btn', function() {
            if ($(this).is(':disabled')) return;
            
            const page = parseInt($(this).data('page'));
            if (page && page !== currentPage) {
                goToPage(page);
            }
        });
    }
    
    function goToPage(page) {
        const totalPages = Math.ceil(currentSearchResults.length / itemsPerPage);
        if (page < 1 || page > totalPages) return;
        
        currentPage = page;
        displaySearchResultsPage();
        displayPagination();
        
        const $searchSection = $('#searchResultsSection');
        $('html, body').animate({
            scrollTop: $searchSection.offset().top - 100
        }, 300);
    }

    function clearSearchResults() {
        currentSearchResults = [];
        originalSearchResults = [];
        currentPage = 1;
        
        window.selectedSearchCategory = 'all';
        $('#searchCategoryLabel').text('All');
        $('.search-section__dropdown-item').removeClass('active');
        $('.search-section__dropdown-item[data-category="all"]').addClass('active');
        
        currentPriceRange = 'all';
        $('.search-results__price-filter-btn').removeClass('active');
        $('.search-results__price-filter-btn[data-price-range="all"]').addClass('active');
        
        $('#searchResultsSection').hide();
        
        showMainSections();
    }
    
    function initAnimations() {
        if ('IntersectionObserver' in window) {
            const observer = new IntersectionObserver((entries) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        entry.target.classList.add('animate-fadeInUp');
                    }
                });
            }, {
                threshold: 0.1,
                rootMargin: '0px 0px -50px 0px'
            });
            
            $('.category-item, .value-item, .product-card').each(function() {
                observer.observe(this);
            });
        }
        
        $window.on('scroll', function() {
            const scrolled = $window.scrollTop();
            const parallax = $('.hero-section');
            const speed = scrolled * 0.5;
            
            parallax.css('transform', `translateY(${speed}px)`);
        });
    }
    
    function initNewsletter() {
        const $newsletterForm = $('.newsletter-form');
        const $emailInput = $newsletterForm.find('input[type="email"]');
        const $submitBtn = $newsletterForm.find('button');
        
        $newsletterForm.on('submit', function(e) {
            e.preventDefault();
            
            const email = $emailInput.val();
            if (validateEmail(email)) {
                subscribeNewsletter(email);
            }
        });
        
        function validateEmail(email) {
            const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            return re.test(email);
        }
        
        function subscribeNewsletter(email) {
            // Simulate API call
            $submitBtn.prop('disabled', true).text('Đang đăng ký...');
            
            setTimeout(() => {
                $emailInput.val('');
                $submitBtn.prop('disabled', false).text('Đăng ký');
            }, 2000);
        }
    }
    
    function initFloatingSocial() {
        const $floatingSocial = $('.floating-social');
        
        $window.on('scroll', function() {
            if ($window.scrollTop() > 300) {
                $floatingSocial.addClass('show');
            } else {
                $floatingSocial.removeClass('show');
            }
        });
        
        $('.floating-btn').on('click', function(e) {
            e.preventDefault();
            const type = $(this).attr('class').split(' ')[1];
            handleSocialClick(type);
        });
    }
    
    function handleSocialClick(type) {
        switch(type) {
            case 'facebook':
                window.open('https://facebook.com/hoatuoidanang', '_blank');
                break;
            case 'zalo':
                window.open('https://zalo.me/0905123456', '_blank');
                break;
            case 'phone':
                window.location.href = 'tel:0905123456';
                break;
        }
    }
    
    function initProductFilters() {
        const $filterBtns = $('.filter-btn');
        const $productCards = $('.product-card');
        
        $filterBtns.on('click', function() {
            const filter = $(this).data('filter');
            
            $filterBtns.removeClass('active');
            $(this).addClass('active');
            
            if (filter === 'all') {
                $productCards.show().addClass('animate-fadeInUp');
            } else {
                $productCards.hide();
                $(`.product-card[data-category="${filter}"]`).show().addClass('animate-fadeInUp');
            }
        });
    }
    
    function initCart() {
        let cart = JSON.parse(localStorage.getItem('cart')) || [];
        
        
        updateCartCount();
    }

    
    function initLazyLoading() {
        if ('IntersectionObserver' in window) {
            const imageObserver = new IntersectionObserver((entries, observer) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        const img = entry.target;
                        img.src = img.dataset.src;
                        img.classList.remove('lazy');
                        imageObserver.unobserve(img);
                    }
                });
            });
            
            $('.lazy').each(function() {
                imageObserver.observe(this);
            });
        }
    }
    
    function initBackToTop() {
        const $backToTop = $('<button class="back-to-top"><i class="fas fa-arrow-up"></i></button>');
        $body.append($backToTop);
        
        $window.on('scroll', function() {
            if ($window.scrollTop() > 500) {
                $backToTop.addClass('show');
            } else {
                $backToTop.removeClass('show');
            }
        });
        
        $backToTop.on('click', function() {
            $('html, body').animate({scrollTop: 0}, 800);
        });
    }
    
    
    
    function debounce(func, wait, immediate) {
        let timeout;
        return function executedFunction() {
            const context = this;
            const args = arguments;
            const later = function() {
                timeout = null;
                if (!immediate) func.apply(context, args);
            };
            const callNow = immediate && !timeout;
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
            if (callNow) func.apply(context, args);
        };
    }
    
    function throttle(func, limit) {
        let inThrottle;
        return function() {
            const args = arguments;
            const context = this;
            if (!inThrottle) {
                func.apply(context, args);
                inThrottle = true;
                setTimeout(() => inThrottle = false, limit);
            }
        };
    }
    
    function fetchFlowerData() {
        return fetch('data/flowers.json')
            .then(response => {
                if (!response.ok) {
                    throw new Error('Failed to fetch flower data');
                }
                return response.json();
            })
            .then(data => {
                flowerData = data.flowers || data;
                return flowerData;
            })
            .catch(error => {
                console.error('Error fetching flower data:', error);
                flowerData = [];
                return [];
            });
    }


    function searchFlowers(query) {
        if (!flowerData) {
            return Promise.resolve([]);
        }

        let filteredFlowers = flowerData;
        
        if (window.selectedSearchCategory && window.selectedSearchCategory !== 'all') {
            filteredFlowers = flowerData.filter(flower => 
                flower.categoryName === window.selectedSearchCategory
            );
        }

        const searchResults = filteredFlowers.filter(flower => 
            flower.name.toLowerCase().includes(query.toLowerCase()) ||
            (flower.nameEn && flower.nameEn.toLowerCase().includes(query.toLowerCase())) ||
            (flower.description && flower.description.toLowerCase().includes(query.toLowerCase())) ||
            (flower.tags && flower.tags.some(tag => tag.toLowerCase().includes(query.toLowerCase())))
        );

        return Promise.resolve(searchResults);
    }

    function loadBestSellers() {
        if (!flowerData) {
            return;
        }

        const bestSellers = flowerData.filter(flower => flower.isBestSeller);
        updateBestSellersDisplay(bestSellers);
    }



    function getFlowersByCategory(categoryId) {
        if (!flowerData) {
            return Promise.resolve([]);
        }

        const filteredFlowers = flowerData.filter(flower => flower.category === categoryId);
        return Promise.resolve(filteredFlowers);
    }

    function getFlowerById(id) {
        if (!flowerData) {
            return Promise.resolve(null);
        }

        const flower = flowerData.find(f => f.id === parseInt(id));
        return Promise.resolve(flower);
    }

    function getDiscountedFlowers() {
        if (!flowerData) {
            return Promise.resolve([]);
        }

        const discountedFlowers = flowerData.filter(flower => flower.discount > 0);
        return Promise.resolve(discountedFlowers);
    }

    function updateCategoryDisplay(categories) {
        const categoryContainer = $('.categories-grid');
        if (categoryContainer.length) {
        }
    }

    function updateBestSellersDisplay(flowers) {
    }

    function initProducts() {
        loadBirthdayProducts();
        loadOpeningProducts();
        loadCondolenceProducts();
    }
    
    function loadProductsByCategory(category, displayFunction, fallbackCategory = null) {
        fetchFlowerData().then(flowers => {
            let products = flowers.filter(flower => {
                if (category === 'birthday') {
                    const hasBirthdayTag = flower.tags && flower.tags.some(tag => 
                        tag.toLowerCase().includes('hoa sinh nhật')
                    );
                    return hasBirthdayTag;
                }
                return flower.category === category;
            }).slice(0, 6);
            
            if (products.length === 0 && fallbackCategory) {
                products = flowers.filter(flower => 
                    flower.category && flower.category.toLowerCase().includes(fallbackCategory)
                ).slice(0, 6);
            }
            
            if (products.length === 0) {
                products = flowers.slice(0, 6);
            }
            
            displayFunction(products);
        }).catch(error => {
            console.error(`Error loading ${category} products:`, error);
        });
    }

    function loadBirthdayProducts() {
        loadProductsByCategory('birthday', displayBirthdayProducts, 'sinh nhật');
    }

    function displayProducts(products, gridSelector, emptyMessage = 'Không có sản phẩm nào') {
        const $grid = $(gridSelector);
        $grid.empty();
        
        if (products.length === 0) {
            $grid.html(`<div class="col-12 text-center"><p>${emptyMessage}</p></div>`);
            return;
        }
        
        products.forEach(product => {
            const productHtml = createProductCard(product);
            $grid.append(productHtml);
        });
    }

    function createProductCard(product) {
        return `
            <div class="product-card" data-product-id="${product.id}">
                <img src="${product.image}" alt="${product.name}" class="product-image">
                <div class="product-info">
                    <div class="product-code">Mã SP: ${product.id}</div>
                    <div class="product-name">${product.shortDescription || product.name}</div>
                    <div class="product-price">${formatPrice(product.price)}₫</div>
                    <button class="btn btn-success btn-sm mt-2 add-to-cart" 
                            data-product-id="${product.id}" 
                            data-product-name="${product.name}" 
                            data-product-price="${product.price}">
                        Thêm vào giỏ
                    </button>
                </div>
            </div>
        `;
    }
    
    function displayBirthdayProducts(products) {
        displayProducts(products, '#birthdayProductsGrid', 'Không có sản phẩm hoa sinh nhật nào');
    }
    
    
    function loadOpeningProducts() {
        loadProductsByCategory('hoa-khai-truong', displayOpeningProducts);
    }
    
    function displayOpeningProducts(products) {
        displayProducts(products, '#openingProductsGrid', 'Không có sản phẩm hoa khai trương nào');
    }
    
    function loadCondolenceProducts() {
        loadProductsByCategory('hoa-chia-buon', displayCondolenceProducts);
    }
    
    function displayCondolenceProducts(products) {
        displayProducts(products, '#condolenceProductsGrid', 'Không có sản phẩm hoa chia buồn nào');
    }
    
    window.FlowerShop = {
        searchFlowers,
        getFlowersByCategory,
        getFlowerById,
        getDiscountedFlowers,
        loadBestSellers,
        loadFlowerCategories,
        getFlowerData: () => flowerData,
        getCategories: () => categories,
        reloadBirthdayProducts: loadBirthdayProducts,
        reloadOpeningProducts: loadOpeningProducts,
        reloadCondolenceProducts: loadCondolenceProducts,
        reloadCategories: loadFlowerCategories,
        displayBirthdayProducts: displayBirthdayProducts,
        displayOpeningProducts: displayOpeningProducts,
        displayCondolenceProducts: displayCondolenceProducts
    };
});

const dynamicStyles = `
<style>

/* Back to Top Button */
.back-to-top {
    position: fixed;
    bottom: 30px;
    right: 30px;
    width: 50px;
    height: 50px;
    background: var(--primary-green);
    color: var(--background-white);
    border: none;
    border-radius: var(--border-radius-full);
    cursor: pointer;
    opacity: 0;
    visibility: hidden;
    transition: var(--transition);
    z-index: 1000;
}

.back-to-top.show {
    opacity: 1;
    visibility: visible;
}

.back-to-top:hover {
    background: var(--light-green);
    transform: translateY(-3px);
}

/* Floating Social Show/Hide */
.floating-social {
    opacity: 0;
    visibility: hidden;
    transition: var(--transition);
}

.floating-social.show {
    opacity: 1;
    visibility: visible;
}

/* Navbar Scrolled */
.navbar-scrolled {
    background-color: rgba(45, 90, 39, 0.95) !important;
    backdrop-filter: blur(10px);
    box-shadow: 0 2px 20px var(--shadow-light);
}

/* Lazy Loading */
.lazy {
    opacity: 0;
    transition: opacity 0.3s;
}

.lazy.loaded {
    opacity: 1;
}
</style>
`;

document.head.insertAdjacentHTML('beforeend', dynamicStyles);

// ===== CART PAGE FUNCTIONALITY =====
function initCartPage() {
    if (!window.location.pathname.includes('cart.html')) {
        return;
    }

    loadCartItems();
}

function loadCartItems() {
    const cart = JSON.parse(localStorage.getItem('cart')) || [];
    const emptyCart = document.getElementById('empty-cart');
    const cartWithProducts = document.getElementById('cart-with-products');

    if (cart.length === 0) {
        emptyCart.style.display = 'block';
        cartWithProducts.style.display = 'none';
        return;
    }

    emptyCart.style.display = 'none';
    cartWithProducts.style.display = 'block';

    try {
        let flowers = [];
        
        const savedFlowers = localStorage.getItem('flowersData');
        if (savedFlowers) {
            flowers = JSON.parse(savedFlowers);
        } else {
            fetch('data/flowers.json')
                .then(response => response.json())
                .then(data => {
                    flowers = data;
                    localStorage.setItem('flowersData', JSON.stringify(data));
                    renderCartItems(cart, flowers);
                    updateCartSummary(cart);
                })
                .catch(error => {
                    renderCartItems(cart, []);
                    updateCartSummary(cart);
                });
            return;
        }
        
        renderCartItems(cart, flowers);
        updateCartSummary(cart);
    } catch (error) {
        renderCartItems(cart, []);
        updateCartSummary(cart);
    }
}

function renderCartItems(cart, flowers) {
    const cartItemsContainer = document.getElementById('cart-items');
    cartItemsContainer.innerHTML = '';

    cart.forEach(cartItem => {
        const product = flowers.find(flower => flower.id === cartItem.id) || {
            id: cartItem.id,
            name: cartItem.name || 'Sản phẩm không xác định',
            price: cartItem.price || 0,
            image: cartItem.image || 'https://via.placeholder.com/80x80'
        };

        const subtotal = product.price * cartItem.quantity;
        const formattedPrice = formatPrice(product.price);
        const formattedSubtotal = formatPrice(subtotal);

        const cartItemHTML = `
            <div class="cart-item" data-product-id="${product.id}">
                <div class="product-info">
                    <button class="remove-btn" onclick="removeFromCart(${product.id})">
                        <i class="fas fa-times"></i>
                    </button>
                    <img src="${product.image}" alt="${product.name}" class="product-image">
                    <div class="product-details">
                        <h4 class="product-name">${product.name}</h4>
                    </div>
                </div>
                <div class="product-price">${formattedPrice}</div>
                <div class="quantity-controls">
                    <button class="quantity-btn" onclick="updateQuantity(${product.id}, -1)">-</button>
                    <input type="number" class="quantity-input" value="${cartItem.quantity}" 
                           min="1" onchange="updateQuantityInput(${product.id}, this.value)">
                    <button class="quantity-btn" onclick="updateQuantity(${product.id}, 1)">+</button>
                </div>
                <div class="item-subtotal">${formattedSubtotal}</div>
            </div>
        `;

        cartItemsContainer.insertAdjacentHTML('beforeend', cartItemHTML);
    });
}

function updateCartSummary(cart) {
    const subtotal = cart.reduce((sum, item) => {
        const product = JSON.parse(localStorage.getItem('cart')).find(cartItem => cartItem.id === item.id);
        return sum + (product.price * item.quantity);
    }, 0);

    document.getElementById('cart-subtotal').textContent = formatPrice(subtotal);
    document.getElementById('cart-total').textContent = formatPrice(subtotal);
}

function formatPrice(price) {
    return new Intl.NumberFormat('vi-VN', {
        style: 'currency',
        currency: 'VND'
    }).format(price).replace('₫', '₫');
}

function removeFromCart(productId) {
    let cart = JSON.parse(localStorage.getItem('cart')) || [];
    cart = cart.filter(item => item.id !== productId);
    localStorage.setItem('cart', JSON.stringify(cart));
    
    loadCartItems();
    
    if (typeof updateCartCount === 'function') {
        updateCartCount();
    }
}

function updateQuantity(productId, change) {
    let cart = JSON.parse(localStorage.getItem('cart')) || [];
    const item = cart.find(item => item.id === productId);
    
    if (item) {
        item.quantity += change;
        if (item.quantity < 1) {
            item.quantity = 1;
        }
        localStorage.setItem('cart', JSON.stringify(cart));
        
        loadCartItems();
        
        if (typeof updateCartCount === 'function') {
            updateCartCount();
        }
    }
}

function updateQuantityInput(productId, newQuantity) {
    const quantity = parseInt(newQuantity);
    if (quantity < 1) return;
    
    let cart = JSON.parse(localStorage.getItem('cart')) || [];
    const item = cart.find(item => item.id === productId);
    
    if (item) {
        item.quantity = quantity;
        localStorage.setItem('cart', JSON.stringify(cart));
        
        loadCartItems();
        
        if (typeof updateCartCount === 'function') {
            updateCartCount();
        }
    }
}

function addToCart(productId, productName, productPrice, productImage) {
    let cart = JSON.parse(localStorage.getItem('cart')) || [];
    const existingItem = cart.find(item => item.id === productId);
    
    if (existingItem) {
        existingItem.quantity += 1;
    } else {
        cart.push({
            id: productId,
            name: productName,
            price: productPrice,
            image: productImage || 'https://via.placeholder.com/80x80',
            quantity: 1
        });
    }
    
    localStorage.setItem('cart', JSON.stringify(cart));
    updateCartCount();
}

function updateCartCount() {
    const cart = JSON.parse(localStorage.getItem('cart')) || [];
    const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
    $('.cart-count').text(totalItems);
}

function bindCartEvents() {
    // Add to cart events
    $(document).on('click', '.add-to-cart', function(e) {
        e.preventDefault();
        e.stopPropagation();
        
        console.log('Add to cart clicked!');
        
        const productId = parseInt($(this).data('product-id'));
        const productName = $(this).data('product-name');
        const productPrice = parseInt($(this).data('product-price'));
        const productImage = $(this).closest('.product-card').find('.product-image').attr('src');
        
        console.log('Product data:', { productId, productName, productPrice, productImage });
        
        addToCart(productId, productName, productPrice, productImage);
    });

    // Search results add to cart events
    $(document).on('click', '.search-results__product-card-add-btn', function(e) {
        e.stopPropagation();
        const productId = parseInt($(this).data('product-id'));
        const productName = $(this).data('product-name');
        const productPrice = parseInt($(this).data('product-price'));
        const productImage = $(this).closest('.search-results__product-card').find('.search-results__product-card-image').attr('src');
        
        addToCart(productId, productName, productPrice, productImage);
    });

    // Checkout button
    const checkoutBtn = document.getElementById('btn-checkout');
    if (checkoutBtn) {
        checkoutBtn.addEventListener('click', function() {
            if (confirm('Bạn có chắc chắn muốn thanh toán đơn hàng này?')) {
                localStorage.removeItem('cart');
                alert('Thanh toán thành công! Cảm ơn bạn đã mua hàng.');
                loadCartItems();
                
                if (typeof updateCartCount === 'function') {
                    updateCartCount();
                }
            }
        });
    }
}

$(document).ready(function() {
    initCartPage();
    bindCartEvents();
});


