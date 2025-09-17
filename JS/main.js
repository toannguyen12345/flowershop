// MAIN.JS - JavaScript chính với jQuery và các chức năng tương tác

$(document).ready(function() {
    'use strict';
    
    // ===== GLOBAL VARIABLES =====
    const $window = $(window);
    const $document = $(document);
    const $body = $('body');
    let flowerData = [];
    let categories = [];
    let currentSearchResults = [];
    let originalSearchResults = []; // Lưu kết quả gốc chưa filter
    let currentPage = 1;
    let itemsPerPage = 9;
    let currentPriceRange = 'all';
    
    // ===== INITIALIZATION =====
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
        initBirthdayProducts();
        
        // Delay để đảm bảo DOM đã load xong
        setTimeout(() => {
            try {
                initOpeningProducts();
            } catch (error) {
                console.error('Error calling initOpeningProducts:', error);
            }
        }, 100);
        
        setTimeout(() => {
            try {
                initCondolenceProducts();
            } catch (error) {
                console.error('Error calling initCondolenceProducts:', error);
            }
        }, 200);
    }

    // ===== FLOWER DATA INITIALIZATION =====
    function initFlowerData() {
        // Load flower data from JSON first
        fetchFlowerData().then(flowers => {
            // Load categories after data is loaded
            loadFlowerCategories();
            // Load best sellers
            loadBestSellers();
        }).catch(error => {
            // Fallback to static data
            loadFlowerCategories();
            loadBestSellers();
        });
    }
    
    // ===== LOAD FLOWER CATEGORIES =====
    function loadFlowerCategories() {
        // Load categories from JSON data
        fetchFlowerData().then(flowers => {
            const categories = getUniqueCategories(flowers);
            displayCategories(categories);
        }).catch(error => {
            // Show empty state if JSON fails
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
        
        return Array.from(categoryMap.values()).slice(0, 6); // Limit to 6 categories
    }
    
    function displayCategories(categories) {
        const grid = $('#categoriesGrid');
        grid.empty();
        
        categories.forEach(category => {
            const categoryHtml = `
                <div class="category-item">
                    <img src="${category.image}" alt="${category.name}" class="category-image">
                    <div class="category-name">${category.name}</div>
                </div>
            `;
            grid.append(categoryHtml);
        });
    }
    
    // ===== SMOOTH SCROLL =====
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
    
    // ===== NAVBAR FUNCTIONALITY =====
    function initNavbar() {
        const $navbar = $('.navbar');
        const $navToggler = $('.navbar-toggler');
        const $navCollapse = $('.navbar-collapse');
        
        // Navbar scroll effect
        $window.on('scroll', function() {
            if ($window.scrollTop() > 100) {
                $navbar.addClass('navbar-scrolled');
            } else {
                $navbar.removeClass('navbar-scrolled');
            }
        });
        
        // Close mobile menu when clicking on links
        $('.nav-link').on('click', function() {
            if ($navCollapse.hasClass('show')) {
                $navToggler.click();
            }
        });
        
        // Active link highlighting
        $('.nav-link').on('click', function() {
            $('.nav-link').removeClass('active');
            $(this).addClass('active');
        });
    }
    
    // ===== SEARCH FUNCTIONALITY =====
    function initSearch() {
        const $searchInput = $('#searchInput');
        const $searchBtn = $('#searchBtn');
        const $searchCategoryLabel = $('#searchCategoryLabel');
        const $categoryDropdown = $('.search-section__category-dropdown');
        const $categoryDropdownMenu = $('#categoryDropdownMenu');
        
        console.log('Initializing search functionality');
        console.log('Search label found:', $searchCategoryLabel.length);
        console.log('Dropdown found:', $categoryDropdown.length);
        console.log('Menu found:', $categoryDropdownMenu.length);
        
        // Load categories for dropdown
        loadSearchCategories();
        
        // Set default category to "all" and active
        window.selectedSearchCategory = 'all';
        $('.search-section__dropdown-item[data-category="all"]').addClass('active');
        
        // Ensure dropdown has basic functionality even if data loading fails
        setTimeout(() => {
            if ($categoryDropdownMenu.find('.search-section__dropdown-item').length <= 1) {
                console.log('Adding fallback categories');
                const fallbackCategories = [
                    'Hoa Sinh Nhật',
                    'Hoa Khai Trương', 
                    'Hoa Chia Buồn',
                    'Hoa Chúc Mừng',
                    'Hoa Cưới',
                    'Hoa Tulip'
                ];
                
                fallbackCategories.forEach(category => {
                    const categoryHtml = `
                        <div class="search-section__dropdown-item" data-category="${category}">
                            ${category}
                        </div>
                    `;
                    $categoryDropdownMenu.append(categoryHtml);
                });
                
                // Re-bind click handlers
                $categoryDropdownMenu.off('click', '.search-section__dropdown-item').on('click', '.search-section__dropdown-item', function(e) {
                    e.stopPropagation();
                    const category = $(this).data('category');
                    selectCategory(category, $(this).text());
                });
            }
        }, 1000);
        
        // Dropdown toggle
        $searchCategoryLabel.on('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            console.log('Search label clicked');
            toggleCategoryDropdown();
        });
        
        // Close dropdown when clicking outside
        $(document).on('click', function(e) {
            if (!$(e.target).closest('.search-section__category-dropdown').length) {
                closeCategoryDropdown();
            }
        });
        
        // Search button click
        $searchBtn.on('click', function(e) {
            e.preventDefault();
            performSearch($searchInput.val());
        });
        
        // Enter key search
        $searchInput.on('keypress', function(e) {
            if (e.which === 13) {
                e.preventDefault();
                performSearch($(this).val());
            }
        });
        
        // Search input handling (no suggestions)
        $searchInput.on('input', function() {
            const query = $(this).val();
            // Nếu search input trống, clear search results và hiện lại sections
            if (query.length === 0) {
                clearSearchResults();
            }
        });
    }
    
    function loadSearchCategories() {
        fetchFlowerData().then(flowers => {
            const categories = getUniqueCategories(flowers);
            const $dropdownMenu = $('#categoryDropdownMenu');
            
            // Clear existing items except "Tất cả"
            $dropdownMenu.find('.search-section__dropdown-item:not([data-category="all"])').remove();
            
            // Add categories to dropdown
            categories.forEach(category => {
                const categoryHtml = `
                    <div class="dropdown-item" data-category="${category.name}">
                        ${category.name}
                    </div>
                `;
                $dropdownMenu.append(categoryHtml);
            });
            
            // Add click handlers for category items (use event delegation)
            $dropdownMenu.off('click', '.dropdown-item').on('click', '.dropdown-item', function(e) {
                e.stopPropagation();
                const category = $(this).data('category');
                selectCategory(category, $(this).text());
            });
            
            console.log('Categories loaded:', categories);
            
        }).catch(error => {
            console.error('Error loading search categories:', error);
            // Fallback with static categories
            const staticCategories = [
                { name: 'Hoa Sinh Nhật' },
                { name: 'Hoa Khai Trương' },
                { name: 'Hoa Chia Buồn' },
                { name: 'Hoa Chúc Mừng' },
                { name: 'Hoa Cưới' },
                { name: 'Hoa Tulip' }
            ];
            
            const $dropdownMenu = $('#categoryDropdownMenu');
            $dropdownMenu.find('.search-section__dropdown-item:not([data-category="all"])').remove();
            
            staticCategories.forEach(category => {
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
        });
    }
    
    function toggleCategoryDropdown() {
        const $dropdown = $('.search-section__category-dropdown');
        const $menu = $('#categoryDropdownMenu');
        
        console.log('Toggle dropdown clicked');
        console.log('Dropdown element:', $dropdown.length);
        console.log('Menu element:', $menu.length);
        
        $dropdown.toggleClass('active');
        $menu.toggleClass('show');
        
        console.log('Dropdown active class:', $dropdown.hasClass('active'));
        console.log('Menu show class:', $menu.hasClass('show'));
    }
    
    function closeCategoryDropdown() {
        const $dropdown = $('.search-section__category-dropdown');
        const $menu = $('#categoryDropdownMenu');
        
        $dropdown.removeClass('active');
        $menu.removeClass('show');
    }
    
    function selectCategory(category, categoryName) {
        const $label = $('#searchCategoryLabel');
        const $dropdownItems = $('.search-section__dropdown-item');
        
        // Update label
        $label.text(categoryName);
        
        // Update active state
        $dropdownItems.removeClass('active');
        $(`.search-section__dropdown-item[data-category="${category}"]`).addClass('active');
        
        // Close dropdown
        closeCategoryDropdown();
        
        // Store selected category for search
        window.selectedSearchCategory = category;
        
        // Nếu chọn "Tất cả" thì clear search results
        if (category === 'all') {
            clearSearchResults();
            showNotification('Đã chọn tất cả danh mục', 'info');
        } else {
            // Tự động search theo category đã chọn
            searchByCategory(category, categoryName);
        }
    }
    
    function searchByCategory(category, categoryName) {
        if (!flowerData) {
            showNotification('Dữ liệu sản phẩm chưa sẵn sàng', 'warning');
            return;
        }
        
        // Filter sản phẩm theo category
        const filteredResults = flowerData.filter(flower => 
            flower.categoryName === category
        );
        
        if (filteredResults.length > 0) {
            // Lưu kết quả search gốc
            originalSearchResults = filteredResults;
            currentSearchResults = filteredResults;
            currentPage = 1;
            
            // Ẩn các section hiện tại
            hideMainSections();
            
            // Hiển thị search results section với phân trang
            showSearchResultsSection(`Danh mục: ${categoryName}`, filteredResults);
            
            // Hiển thị thông báo
            showNotification(`Tìm thấy ${filteredResults.length} sản phẩm trong danh mục "${categoryName}"`, 'success');
        } else {
            showNotification(`Không có sản phẩm nào trong danh mục "${categoryName}"`, 'warning');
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
            // Lưu kết quả search gốc và reset về trang 1
            originalSearchResults = results;
            currentSearchResults = results;
            currentPage = 1;
            
            // Ẩn các section hiện tại
            hideMainSections();
            
            // Hiển thị search results section với phân trang
            showSearchResultsSection(query, results);
            
            // Hiển thị thông báo
            showNotification(`Tìm thấy ${results.length} sản phẩm cho "${query}"`, 'success');
        } else {
            showNotification(`Không tìm thấy sản phẩm nào cho "${query}"`, 'warning');
        }
    }

    function hideMainSections() {
        // Ẩn các section chính
        $('.banner-section').hide();
        $('#categoriesSection').hide();
        $('#birthdaySection').hide();
        $('#openingSection').hide();
        $('#condolenceSection').hide();
    }

    function showMainSections() {
        // Hiển thị lại các section chính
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
        
        // Cập nhật tiêu đề
        $searchTitle.text(`Kết quả tìm kiếm cho "${query}" (${results.length} sản phẩm)`);
        
        // Reset price filter về "Tất cả"
        currentPriceRange = 'all';
        $('.search-results__price-filter-btn').removeClass('active');
        $('.search-results__price-filter-btn[data-price-range="all"]').addClass('active');
        
        // Hiển thị sản phẩm cho trang hiện tại
        displaySearchResultsPage();
        
        // Hiển thị pagination
        displayPagination();
        
        // Khởi tạo price filter
        initPriceFilter();
        
        // Hiển thị section
        $searchSection.show();
        
        // Scroll đến section search results
        $('html, body').animate({
            scrollTop: $searchSection.offset().top - 100
        }, 500);
    }
    
    function initPriceFilter() {
        $('.search-results__price-filter-btn').off('click').on('click', function() {
            const priceRange = $(this).data('price-range');
            
            // Update active button
            $('.search-results__price-filter-btn').removeClass('active');
            $(this).addClass('active');
            
            // Filter by price range
            filterByPriceRange(priceRange);
        });
    }
    
    function filterByPriceRange(priceRange) {
        currentPriceRange = priceRange;
        currentPage = 1; // Reset về trang 1
        
        let filteredResults = originalSearchResults; // Filter từ kết quả gốc
        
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
        
        // Cập nhật kết quả hiện tại
        currentSearchResults = filteredResults;
        
        // Hiển thị lại sản phẩm và pagination
        displaySearchResultsPage();
        displayPagination();
        
        // Cập nhật tiêu đề
        const originalQuery = $('#searchResultsTitle').text().split(' (')[0];
        $('#searchResultsTitle').text(`${originalQuery} (${filteredResults.length} sản phẩm)`);
    }
    
    function displaySearchResultsPage() {
        const $searchGrid = $('#searchResultsGrid');
        const startIndex = (currentPage - 1) * itemsPerPage;
        const endIndex = startIndex + itemsPerPage;
        const pageResults = currentSearchResults.slice(startIndex, endIndex);
        
        // Xóa kết quả cũ
        $searchGrid.empty();
        
        // Hiển thị kết quả cho trang hiện tại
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
        
        // Thêm event handlers cho các nút add to cart
        $searchGrid.off('click', '.search-results__product-card-add-btn').on('click', '.search-results__product-card-add-btn', function(e) {
            e.stopPropagation();
            const productId = $(this).data('product-id');
            const productName = $(this).data('product-name');
            const productPrice = $(this).data('product-price');
            
            if (window.FlowerShop && window.FlowerShop.addToCart) {
                window.FlowerShop.addToCart(productId, productName, productPrice);
            } else {
                showNotification('Chức năng giỏ hàng chưa sẵn sàng', 'warning');
            }
        });
    }
    
    function displayPagination() {
        const totalItems = currentSearchResults.length;
        const totalPages = Math.ceil(totalItems / itemsPerPage);
        const startItem = (currentPage - 1) * itemsPerPage + 1;
        const endItem = Math.min(currentPage * itemsPerPage, totalItems);
        
        // Cập nhật thông tin pagination
        const $paginationInfo = $('#paginationInfo');
        $paginationInfo.html(`
            Hiển thị <span class="results-count">${startItem}-${endItem}</span> 
            trong tổng số <span class="results-count">${totalItems}</span> sản phẩm
        `);
        
        // Tạo nút pagination
        const $paginationControls = $('#paginationControls');
        $paginationControls.empty();
        
        // Nút Previous
        const prevBtn = `
            <button class="search-results__pagination-btn search-results__pagination-btn--prev" ${currentPage === 1 ? 'disabled' : ''}>
                <i class="fas fa-chevron-left"></i> Trước
            </button>
        `;
        $paginationControls.append(prevBtn);
        
        // Nút số trang
        const $numbersContainer = $('<div class="search-results__pagination-numbers"></div>');
        
        // Logic hiển thị số trang
        let startPage = Math.max(1, currentPage - 2);
        let endPage = Math.min(totalPages, currentPage + 2);
        
        // Điều chỉnh để luôn hiển thị 5 trang nếu có thể
        if (endPage - startPage < 4) {
            if (startPage === 1) {
                endPage = Math.min(totalPages, startPage + 4);
        } else {
                startPage = Math.max(1, endPage - 4);
            }
        }
        
        // Trang đầu
        if (startPage > 1) {
            $numbersContainer.append(`<button class="search-results__pagination-btn" data-page="1">1</button>`);
            if (startPage > 2) {
                $numbersContainer.append(`<span class="search-results__pagination-ellipsis">...</span>`);
            }
        }
        
        // Các trang giữa
        for (let i = startPage; i <= endPage; i++) {
            const activeClass = i === currentPage ? 'active' : '';
            $numbersContainer.append(`<button class="search-results__pagination-btn ${activeClass}" data-page="${i}">${i}</button>`);
        }
        
        // Trang cuối
        if (endPage < totalPages) {
            if (endPage < totalPages - 1) {
                $numbersContainer.append(`<span class="search-results__pagination-ellipsis">...</span>`);
            }
            $numbersContainer.append(`<button class="search-results__pagination-btn" data-page="${totalPages}">${totalPages}</button>`);
        }
        
        $paginationControls.append($numbersContainer);
        
        // Nút Next
        const nextBtn = `
            <button class="search-results__pagination-btn search-results__pagination-btn--next" ${currentPage === totalPages ? 'disabled' : ''}>
                Sau <i class="fas fa-chevron-right"></i>
            </button>
        `;
        $paginationControls.append(nextBtn);
        
        // Thêm event handlers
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
        
        // Scroll lên đầu section
        const $searchSection = $('#searchResultsSection');
        $('html, body').animate({
            scrollTop: $searchSection.offset().top - 100
        }, 300);
    }

    function clearSearchResults() {
        // Reset pagination
        currentSearchResults = [];
        originalSearchResults = [];
        currentPage = 1;
        
        // Reset category selection
        window.selectedSearchCategory = 'all';
        $('#searchCategoryLabel').text('All');
        $('.search-section__dropdown-item').removeClass('active');
        $('.search-section__dropdown-item[data-category="all"]').addClass('active');
        
        // Reset price filter
        currentPriceRange = 'all';
        $('.search-results__price-filter-btn').removeClass('active');
        $('.search-results__price-filter-btn[data-price-range="all"]').addClass('active');
        
        // Ẩn search results section
        $('#searchResultsSection').hide();
        
        // Hiển thị lại các section chính
        showMainSections();
    }
    
    // ===== ANIMATIONS =====
    function initAnimations() {
        // Intersection Observer for scroll animations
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
            
            // Observe elements for animation
            $('.category-item, .value-item, .product-card').each(function() {
                observer.observe(this);
            });
        }
        
        // Parallax effect for hero section
        $window.on('scroll', function() {
            const scrolled = $window.scrollTop();
            const parallax = $('.hero-section');
            const speed = scrolled * 0.5;
            
            parallax.css('transform', `translateY(${speed}px)`);
        });
    }
    
    // ===== NEWSLETTER =====
    function initNewsletter() {
        const $newsletterForm = $('.newsletter-form');
        const $emailInput = $newsletterForm.find('input[type="email"]');
        const $submitBtn = $newsletterForm.find('button');
        
        $newsletterForm.on('submit', function(e) {
            e.preventDefault();
            
            const email = $emailInput.val();
            if (validateEmail(email)) {
                subscribeNewsletter(email);
            } else {
                showNotification('Vui lòng nhập email hợp lệ', 'error');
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
                showNotification('Đăng ký thành công! Cảm ơn bạn đã quan tâm.', 'success');
                $emailInput.val('');
                $submitBtn.prop('disabled', false).text('Đăng ký');
            }, 2000);
        }
    }
    
    // ===== FLOATING SOCIAL =====
    function initFloatingSocial() {
        const $floatingSocial = $('.floating-social');
        
        // Show/hide based on scroll position
        $window.on('scroll', function() {
            if ($window.scrollTop() > 300) {
                $floatingSocial.addClass('show');
            } else {
                $floatingSocial.removeClass('show');
            }
        });
        
        // Add click handlers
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
    
    // ===== PRODUCT FILTERS =====
    function initProductFilters() {
        const $filterBtns = $('.filter-btn');
        const $productCards = $('.product-card');
        
        $filterBtns.on('click', function() {
            const filter = $(this).data('filter');
            
            // Update active button
            $filterBtns.removeClass('active');
            $(this).addClass('active');
            
            // Filter products
            if (filter === 'all') {
                $productCards.show().addClass('animate-fadeInUp');
            } else {
                $productCards.hide();
                $(`.product-card[data-category="${filter}"]`).show().addClass('animate-fadeInUp');
            }
        });
    }
    
    // ===== CART FUNCTIONALITY =====
    function initCart() {
        let cart = JSON.parse(localStorage.getItem('cart')) || [];
        
        // Add to cart
        $('.add-to-cart').on('click', function() {
            const productId = $(this).data('product-id');
            const productName = $(this).data('product-name');
            const productPrice = $(this).data('product-price');
            
            addToCart(productId, productName, productPrice);
        });
        
        function addToCart(id, name, price) {
            const existingItem = cart.find(item => item.id === id);
            
            if (existingItem) {
                existingItem.quantity += 1;
            } else {
                cart.push({
                    id: id,
                    name: name,
                    price: price,
                    quantity: 1
                });
            }
            
            localStorage.setItem('cart', JSON.stringify(cart));
            updateCartUI();
            showNotification('Đã thêm vào giỏ hàng!', 'success');
        }
        
        function updateCartUI() {
            const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
            $('.cart-badge').text(totalItems);
        }
        
        // Initialize cart UI
        updateCartUI();
    }
    
    // ===== LAZY LOADING =====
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
    
    // ===== BACK TO TOP =====
    function initBackToTop() {
        // Create back to top button
        const $backToTop = $('<button class="back-to-top"><i class="fas fa-arrow-up"></i></button>');
        $body.append($backToTop);
        
        // Show/hide based on scroll position
        $window.on('scroll', function() {
            if ($window.scrollTop() > 500) {
                $backToTop.addClass('show');
            } else {
                $backToTop.removeClass('show');
            }
        });
        
        // Scroll to top on click
        $backToTop.on('click', function() {
            $('html, body').animate({scrollTop: 0}, 800);
        });
    }
    
    // ===== NOTIFICATION SYSTEM =====
    function showNotification(message, type = 'info') {
        const $notification = $(`
            <div class="notification notification-${type}">
                <i class="fas fa-${getNotificationIcon(type)}"></i>
                <span>${message}</span>
                <button class="notification-close">&times;</button>
            </div>
        `);
        
        $body.append($notification);
        
        // Auto remove after 5 seconds
        setTimeout(() => {
            $notification.remove();
        }, 5000);
        
        // Manual close
        $notification.find('.notification-close').on('click', function() {
            $notification.remove();
        });
    }
    
    function getNotificationIcon(type) {
        const icons = {
            'success': 'check-circle',
            'error': 'exclamation-circle',
            'warning': 'exclamation-triangle',
            'info': 'info-circle'
        };
        return icons[type] || 'info-circle';
    }
    
    // ===== UTILITY FUNCTIONS =====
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
    
    // ===== JSON DATA FUNCTIONS =====

    function fetchFlowerData() {
        return fetch('data/flowers.json')
            .then(response => {
                if (!response.ok) {
                    throw new Error('Failed to fetch flower data');
                }
                return response.json();
            })
            .then(data => {
                flowerData = data.flowers || data; // Handle both formats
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
        
        // Filter by selected category if not "all"
        if (window.selectedSearchCategory && window.selectedSearchCategory !== 'all') {
            filteredFlowers = flowerData.filter(flower => 
                flower.categoryName === window.selectedSearchCategory
            );
        }

        // Search within filtered results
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
        // Cập nhật hiển thị danh mục hoa
        const categoryContainer = $('.categories-grid');
        if (categoryContainer.length) {
            // Logic để cập nhật danh mục
        }
    }

    function updateBestSellersDisplay(flowers) {
        // Cập nhật hiển thị sản phẩm bán chạy
    }

    // ===== BIRTHDAY PRODUCTS INITIALIZATION =====
    function initBirthdayProducts() {
        loadBirthdayProducts();
    }
    
    // ===== OPENING PRODUCTS INITIALIZATION =====
    function initOpeningProducts() {
        loadOpeningProducts();
    }
    
    // ===== CONSOLENCE PRODUCTS INITIALIZATION =====
    function initCondolenceProducts() {
        loadCondolenceProducts();
    }
    
    function loadBirthdayProducts() {
        // Load data from JSON file
        fetchFlowerData().then(flowers => {
            // Filter flowers that have "hoa sinh nhật" in their tags
            const birthdayProducts = flowers.filter(flower => {
                const hasBirthdayTag = flower.tags && flower.tags.some(tag => 
                    tag.toLowerCase().includes('hoa sinh nhật')
                );
                return hasBirthdayTag;
            }).slice(0, 6); // Take only first 6 products
            
            if (birthdayProducts.length === 0) {
                // Try alternative filter - maybe category contains birthday
                const altBirthdayProducts = flowers.filter(flower => 
                    flower.category && flower.category.toLowerCase().includes('sinh nhật')
                ).slice(0, 6);
                if (altBirthdayProducts.length > 0) {
                    displayBirthdayProducts(altBirthdayProducts);
                    return;
                }
                
                // If still no results, show first 6 flowers for testing
                const testProducts = flowers.slice(0, 6);
                displayBirthdayProducts(testProducts);
                return;
            }
            
            displayBirthdayProducts(birthdayProducts);
        }).catch(error => {
            console.error('Error loading birthday products:', error);
            // Fallback to static data if JSON fails
            const staticBirthdayProducts = [
                {
                    id: 1,
                    name: "Hoa Hồng Đỏ Sinh Nhật",
                    shortDescription: "Bó hoa hồng đỏ 12 bông cho sinh nhật",
                    price: 350000,
                    image: "https://images.unsplash.com/photo-1518895949257-7621c3c786d7?w=400&h=400&fit=crop"
                },
                {
                    id: 2,
                    name: "Hoa Tulip Vàng Sinh Nhật",
                    shortDescription: "Bó hoa tulip vàng cho sinh nhật",
                    price: 420000,
                    image: "https://images.unsplash.com/photo-1490750967868-88aa4486c946?w=400&h=400&fit=crop"
                },
                {
                    id: 3,
                    name: "Hoa Cẩm Chướng Sinh Nhật",
                    shortDescription: "Bó hoa cẩm chướng đa màu cho sinh nhật",
                    price: 280000,
                    image: "https://images.unsplash.com/photo-1574680096145-d05b474e2155?w=400&h=400&fit=crop"
                }
            ];
            displayBirthdayProducts(staticBirthdayProducts);
        });
    }
    
    function displayBirthdayProducts(products) {
        const grid = $('#birthdayProductsGrid');
        grid.empty();
        
        if (products.length === 0) {
            grid.html('<div class="col-12 text-center"><p>Không có sản phẩm hoa sinh nhật nào</p></div>');
            return;
        }
        
        products.forEach(product => {
            const productHtml = `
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
            grid.append(productHtml);
        });
        
        // Add click handlers for product cards
        $('.product-card').on('click', function(e) {
            // Don't trigger if clicking on button
            if ($(e.target).hasClass('add-to-cart') || $(e.target).closest('.add-to-cart').length) {
                return;
            }
            
            const productId = $(this).data('product-id');
            const productName = $(this).find('.product-name').text();
            const productPrice = $(this).find('.product-price').text().replace(/[^\d]/g, '');
            
            showNotification(`Đã chọn sản phẩm: ${productName}`, 'info');
        });
        
        // Add click handlers for add to cart buttons
        $('.add-to-cart').on('click', function(e) {
            e.stopPropagation();
            const productId = $(this).data('product-id');
            const productName = $(this).data('product-name');
            const productPrice = $(this).data('product-price');
            
            // Use the global addToCart function
            if (window.FlowerShop && window.FlowerShop.addToCart) {
                window.FlowerShop.addToCart(productId, productName, productPrice);
            } else {
                showNotification('Chức năng giỏ hàng chưa sẵn sàng', 'warning');
            }
        });
    }
    
    function formatPrice(price) {
        return new Intl.NumberFormat('vi-VN').format(price);
    }
    
    // ===== LOAD OPENING PRODUCTS =====
    function loadOpeningProducts() {
        // Load data from JSON file
        fetchFlowerData().then(flowers => {
            // Filter flowers by category "hoa-khai-truong"
            const openingProducts = flowers.filter(flower => {
                return flower.category === 'hoa-khai-truong';
            }).slice(0, 6); // Take only first 6 products
            
            if (openingProducts.length === 0) {
                const testProducts = flowers.slice(0, 6);
                displayOpeningProducts(testProducts);
                return;
            }
            
            displayOpeningProducts(openingProducts);
        }).catch(error => {
            console.error('Error loading opening products:', error);
            // Fallback to static data if JSON fails
            const staticOpeningProducts = [
                {
                    id: 101,
                    name: "Hoa Tulip Vàng Khai Trương",
                    shortDescription: "Bó hoa tulip vàng cho khai trương",
                    price: 420000,
                    image: "https://images.unsplash.com/photo-1490750967868-88aa4486c946?w=400&h=400&fit=crop"
                },
                {
                    id: 102,
                    name: "Hoa Hướng Dương Khai Trương",
                    shortDescription: "Bó hoa hướng dương cho khai trương",
                    price: 380000,
                    image: "https://images.unsplash.com/photo-1597848212624-e17eb5d2b5e3?w=400&h=400&fit=crop"
                },
                {
                    id: 103,
                    name: "Hoa Cúc Vàng Khai Trương",
                    shortDescription: "Bó hoa cúc vàng cho khai trương",
                    price: 320000,
                    image: "https://images.unsplash.com/photo-1574680096145-d05b474e2155?w=400&h=400&fit=crop"
                }
            ];
            displayOpeningProducts(staticOpeningProducts);
        });
    }
    
    function displayOpeningProducts(products) {
        const grid = $('#openingProductsGrid');
        
        if (grid.length === 0) {
            console.error('Opening grid element not found!');
            return;
        }
        
        grid.empty();
        
        if (products.length === 0) {
            grid.html('<div class="col-12 text-center"><p>Không có sản phẩm hoa khai trương nào</p></div>');
            return;
        }
        
        products.forEach(product => {
            const productHtml = `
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
            grid.append(productHtml);
        });
        
        // Add click handlers for product cards
        $('.product-card').on('click', function(e) {
            // Don't trigger if clicking on button
            if ($(e.target).hasClass('add-to-cart') || $(e.target).closest('.add-to-cart').length) {
                return;
            }
            
            const productId = $(this).data('product-id');
            const productName = $(this).find('.product-name').text();
            const productPrice = $(this).find('.product-price').text().replace(/[^\d]/g, '');
            
            showNotification(`Đã chọn sản phẩm: ${productName}`, 'info');
        });
        
        // Add click handlers for add to cart buttons
        $('.add-to-cart').on('click', function(e) {
            e.stopPropagation();
            const productId = $(this).data('product-id');
            const productName = $(this).data('product-name');
            const productPrice = $(this).data('product-price');
            
            // Use the global addToCart function
            if (window.FlowerShop && window.FlowerShop.addToCart) {
                window.FlowerShop.addToCart(productId, productName, productPrice);
            } else {
                showNotification('Chức năng giỏ hàng chưa sẵn sàng', 'warning');
            }
        });
    }
    
    // ===== LOAD CONSOLENCE PRODUCTS =====
    function loadCondolenceProducts() {
        // Load data from JSON file
        fetchFlowerData().then(flowers => {
            // Filter flowers by category "hoa-chia-buon"
            const condolenceProducts = flowers.filter(flower => {
                return flower.category === 'hoa-chia-buon';
            }).slice(0, 6); // Take only first 6 products
            
            if (condolenceProducts.length === 0) {
                const testProducts = flowers.slice(0, 6);
                displayCondolenceProducts(testProducts);
                return;
            }
            
            displayCondolenceProducts(condolenceProducts);
        }).catch(error => {
            console.error('Error loading condolence products:', error);
            // Fallback to static data if JSON fails
            const staticCondolenceProducts = [
                {
                    id: 201,
                    name: "Hoa Cúc Trắng Chia Buồn",
                    shortDescription: "Bó hoa cúc trắng cho chia buồn",
                    price: 280000,
                    image: "https://images.unsplash.com/photo-1574680096145-d05b474e2155?w=400&h=400&fit=crop"
                },
                {
                    id: 202,
                    name: "Hoa Ly Trắng Chia Buồn",
                    shortDescription: "Bó hoa ly trắng cho chia buồn",
                    price: 350000,
                    image: "https://images.unsplash.com/photo-1518895949257-7621c3c786d7?w=400&h=400&fit=crop"
                },
                {
                    id: 203,
                    name: "Hoa Hồng Trắng Chia Buồn",
                    shortDescription: "Bó hoa hồng trắng cho chia buồn",
                    price: 320000,
                    image: "https://images.unsplash.com/photo-1490750967868-88aa4486c946?w=400&h=400&fit=crop"
                }
            ];
            displayCondolenceProducts(staticCondolenceProducts);
        });
    }
    
    function displayCondolenceProducts(products) {
        const grid = $('#condolenceProductsGrid');
        
        if (grid.length === 0) {
            console.error('Condolence grid element not found!');
            return;
        }
        
        grid.empty();
        
        if (products.length === 0) {
            grid.html('<div class="col-12 text-center"><p>Không có sản phẩm hoa chia buồn nào</p></div>');
            return;
        }
        
        products.forEach(product => {
            const productHtml = `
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
            grid.append(productHtml);
        });
        
        // Add click handlers for product cards
        $('.product-card').on('click', function(e) {
            // Don't trigger if clicking on button
            if ($(e.target).hasClass('add-to-cart') || $(e.target).closest('.add-to-cart').length) {
                return;
            }
            
            const productId = $(this).data('product-id');
            const productName = $(this).find('.product-name').text();
            const productPrice = $(this).find('.product-price').text().replace(/[^\d]/g, '');
            
            showNotification(`Đã chọn sản phẩm: ${productName}`, 'info');
        });
        
        // Add click handlers for add to cart buttons
        $('.add-to-cart').on('click', function(e) {
            e.stopPropagation();
            const productId = $(this).data('product-id');
            const productName = $(this).data('product-name');
            const productPrice = $(this).data('product-price');
            
            // Use the global addToCart function
            if (window.FlowerShop && window.FlowerShop.addToCart) {
                window.FlowerShop.addToCart(productId, productName, productPrice);
            } else {
                showNotification('Chức năng giỏ hàng chưa sẵn sàng', 'warning');
            }
        });
    }
    
    // ===== EXPORT FOR GLOBAL USE =====
    window.FlowerShop = {
        showNotification,
        addToCart: function(id, name, price) {
            // Expose addToCart function globally
            const cart = JSON.parse(localStorage.getItem('cart')) || [];
            const existingItem = cart.find(item => item.id === id);
            
            if (existingItem) {
                existingItem.quantity += 1;
            } else {
                cart.push({
                    id: id,
                    name: name,
                    price: price,
                    quantity: 1
                });
            }
            
            localStorage.setItem('cart', JSON.stringify(cart));
            $('.cart-badge').text(cart.reduce((sum, item) => sum + item.quantity, 0));
            showNotification('Đã thêm vào giỏ hàng!', 'success');
        },
        // Export flower data functions
        searchFlowers,
        getFlowersByCategory,
        getFlowerById,
        getDiscountedFlowers,
        loadBestSellers,
        loadFlowerCategories,
        // Export data
        getFlowerData: () => flowerData,
        getCategories: () => categories,
        // Force reload birthday products
        reloadBirthdayProducts: loadBirthdayProducts,
        // Force reload opening products
        reloadOpeningProducts: loadOpeningProducts,
        // Force reload condolence products
        reloadCondolenceProducts: loadCondolenceProducts,
        // Force reload categories
        reloadCategories: loadFlowerCategories,
        // Export display functions
        displayBirthdayProducts: displayBirthdayProducts,
        displayOpeningProducts: displayOpeningProducts,
        displayCondolenceProducts: displayCondolenceProducts
    };
});

// ===== CSS FOR DYNAMIC ELEMENTS =====
const dynamicStyles = `
<style>

/* Notifications */
.notification {
    position: fixed;
    top: 20px;
    right: 20px;
    background: white;
    padding: 15px 20px;
    border-radius: 8px;
    box-shadow: 0 5px 20px rgba(0,0,0,0.15);
    display: flex;
    align-items: center;
    gap: 10px;
    z-index: 9999;
    animation: slideInRight 0.3s ease;
}

.notification-success {
    border-left: 4px solid #28a745;
    color: #28a745;
}

.notification-error {
    border-left: 4px solid #dc3545;
    color: #dc3545;
}

.notification-warning {
    border-left: 4px solid #ffc107;
    color: #ffc107;
}

.notification-info {
    border-left: 4px solid #17a2b8;
    color: #17a2b8;
}

.notification-close {
    background: none;
    border: none;
    font-size: 18px;
    cursor: pointer;
    margin-left: auto;
}

/* Back to Top Button */
.back-to-top {
    position: fixed;
    bottom: 30px;
    right: 30px;
    width: 50px;
    height: 50px;
    background: #2d5a27;
    color: white;
    border: none;
    border-radius: 50%;
    cursor: pointer;
    opacity: 0;
    visibility: hidden;
    transition: all 0.3s ease;
    z-index: 1000;
}

.back-to-top.show {
    opacity: 1;
    visibility: visible;
}

.back-to-top:hover {
    background: #4a7c59;
    transform: translateY(-3px);
}

/* Floating Social Show/Hide */
.floating-social {
    opacity: 0;
    visibility: hidden;
    transition: all 0.3s ease;
}

.floating-social.show {
    opacity: 1;
    visibility: visible;
}

/* Animations */
@keyframes slideInRight {
    from {
        transform: translateX(100%);
        opacity: 0;
    }
    to {
        transform: translateX(0);
        opacity: 1;
    }
}

/* Navbar Scrolled */
.navbar-scrolled {
    background-color: rgba(45, 90, 39, 0.95) !important;
    backdrop-filter: blur(10px);
    box-shadow: 0 2px 20px rgba(0,0,0,0.1);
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

// Inject dynamic styles
document.head.insertAdjacentHTML('beforeend', dynamicStyles);
