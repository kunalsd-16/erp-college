// Ajax Navigation Master - No Page Refresh
$(document).ready(function () {

    var config = {
        contentContainer: '#mainContents', // Fixed selector
        loaderSelector: '#ajax-loader',
        activeClass: 'active',
        excludeLinks: '.logout-btn, .no-ajax, [target="_blank"], [href^="#"], [href^="javascript"], [href^="mailto"]'
    };

    // Get anti-forgery token
    function getAntiForgeryToken() {
        return $('input[name="__RequestVerificationToken"]').val();
    }

    if ($(config.contentContainer).length === 0) {
        console.warn('Content container not found');
        return;
    }

    initAjaxNavigation();

    function initAjaxNavigation() {
        $(document).off('click', '.menu-link, .submenu-link, .sidebar-menu a, a.defaultURL, [data-ajax="true"]')
            .on('click', '.menu-link, .submenu-link, .sidebar-menu a, a.defaultURL, [data-ajax="true"]', function (e) {
                var $link = $(this);
                var href = $link.attr('href');

                if (shouldSkipLink($link, href)) {
                    return;
                }

                e.preventDefault();
                loadPageViaAjax(href, $link);
            });

        window.addEventListener('popstate', function () {
            var url = window.location.pathname + window.location.search;
            loadPageViaAjax(url, null);
        });

        setActiveMenuFromUrl();
    }

    function shouldSkipLink($link, href) {
        if (!href || href === '' || href === '#') return true;

        if (href.indexOf('http') === 0 && href.indexOf(window.location.origin) !== 0)
            return true;

        if ($link.is(config.excludeLinks) || $link.closest('.no-ajax').length > 0)
            return true;

        return false;
    }

    function loadPageViaAjax(url, $clickedLink) {
        showLoader();

        $.ajax({
            url: url,
            type: 'GET',
            headers: {
                'X-Requested-With': 'XMLHttpRequest',
                'Request-Verification-Token': getAntiForgeryToken() || ''
            },
            beforeSend: function (xhr) {
                var token = getAntiForgeryToken();
                if (token) {
                    xhr.setRequestHeader('RequestVerificationToken', token);
                }
            },
            success: function (data, textStatus, xhr) {
                hideLoader();

                var contentType = xhr.getResponseHeader("content-type");

                if (contentType && contentType.indexOf("application/json") !== -1) {
                    if (data.sessionExpired) {
                        window.location.href = "/Home/Login";
                        return;
                    }
                }

                if (typeof data === "string") {
                    if (data.toLowerCase().indexOf("login") !== -1 &&
                        (data.toLowerCase().indexOf("<form") !== -1 || data.toLowerCase().indexOf("log in") !== -1)) {
                        window.location.href = "/Account/Login";
                        return;
                    }

                    if (data.indexOf("Antiforgery token") !== -1 || data.indexOf("400") !== -1) {
                        console.warn('Anti-forgery token issue, refreshing page');
                        window.location.href = url;
                        return;
                    }
                }

                updateContent(data, url);

                if (url !== window.location.pathname && url !== window.location.pathname + window.location.search) {
                    history.pushState(null, '', url);
                }

                updateActiveMenu(url, $clickedLink);
                updatePageTitle(data);
                window.scrollTo({ top: 0, behavior: 'smooth' });

                // Execute scripts after content is loaded
                executeScriptsInContent();
            },
            error: function (xhr, status, error) {
                hideLoader();

                if (xhr.status === 401) {
                    window.location.href = "/Account/Login";
                    return;
                }

                if (xhr.status === 400 && xhr.responseText.indexOf("Antiforgery") !== -1) {
                    console.warn('Anti-forgery validation failed, refreshing page');
                    window.location.href = url;
                    return;
                }

                if (xhr.status === 404) {
                    showError('Page not found (404)');
                } else if (xhr.status === 500) {
                    showError('Server error (500)');
                } else {
                    showError('Error loading page: ' + (xhr.statusText || error));
                }
            }
        });
    }

    function updateContent(data, url) {
        var $container = $(config.contentContainer);

        // Extract main content
        var $temp = $('<div>').html(data);
        var $mainContent = $temp.find('#mainContents, .main-contents, .page-content');

        if ($mainContent.length) {
            $container.html($mainContent.html());
        } else {
            $container.html(data);
        }

        // Reinitialize form anti-forgery tokens
        $('form').each(function () {
            if (!$(this).find('input[name="__RequestVerificationToken"]').length) {
                var token = getAntiForgeryToken();
                if (token) {
                    $(this).prepend('<input type="hidden" name="__RequestVerificationToken" value="' + token + '" />');
                }
            }
        });

        document.dispatchEvent(new CustomEvent('ajaxNavigationComplete', { detail: { url: url } }));
        $(document).trigger('ajaxContentLoaded', [url]);
    }

    // NEW FUNCTION: Execute all scripts in the loaded content
    function executeScriptsInContent() {
        // Find all script tags in the main content container
        var $container = $(config.contentContainer);
        var scripts = $container.find('script');

        scripts.each(function () {
            var $script = $(this);
            var scriptContent = $script.html();
            var scriptSrc = $script.attr('src');

            if (scriptSrc) {
                // External script - load dynamically
                $.getScript(scriptSrc).fail(function () {
                    console.warn('Failed to load script:', scriptSrc);
                });
            } else if (scriptContent && scriptContent.trim() !== '') {
                // Inline script - execute it
                try {
                    // Create a new script element to execute the code
                    var newScript = document.createElement('script');
                    newScript.textContent = scriptContent;
                    document.body.appendChild(newScript);
                    document.body.removeChild(newScript);
                } catch (e) {
                    console.error('Script execution error:', e);
                }
            }
        });

        // Also reinitialize Bootstrap components
        if (typeof bootstrap !== 'undefined') {
            // Reinitialize tooltips
            var tooltipTriggerList = [].slice.call(document.querySelectorAll('[data-bs-toggle="tooltip"]'));
            tooltipTriggerList.map(function (tooltipTriggerEl) {
                return new bootstrap.Tooltip(tooltipTriggerEl);
            });

            // Reinitialize popovers
            var popoverTriggerList = [].slice.call(document.querySelectorAll('[data-bs-toggle="popover"]'));
            popoverTriggerList.map(function (popoverTriggerEl) {
                return new bootstrap.Popover(popoverTriggerEl);
            });
        }

        // Trigger custom event for any additional initialization
        $(document).trigger('ajaxScriptsExecuted');
    }

    function updateActiveMenu(url, $clickedLink) {
        $('.menu-link, .submenu-link, a.defaultURL').removeClass(config.activeClass);

        if ($clickedLink && $clickedLink.length) {
            $clickedLink.addClass(config.activeClass);

            var $parentSubmenu = $clickedLink.closest('.submenu');
            if ($parentSubmenu.length) {
                $parentSubmenu.closest('.has-submenu').find('> .menu-item').addClass(config.activeClass);
            }
        } else {
            // Use attribute selector with escaping for special characters
            var escapedUrl = url.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            $(`.menu-link[href="${escapedUrl}"], .submenu-link[href="${escapedUrl}"], a.defaultURL[href="${escapedUrl}"]`)
                .addClass(config.activeClass);
        }

        expandParentGroup();
    }

    function expandParentGroup() {
        var $activeSubmenu = $('.submenu-link.active, .submenu .active');

        if ($activeSubmenu.length) {
            var $parentNavItem = $activeSubmenu.closest('.has-submenu');
            if ($parentNavItem.length && !$parentNavItem.hasClass('open')) {
                $parentNavItem.addClass('open');
                var $toggleIcon = $parentNavItem.find('.submenu-toggle i');
                if ($toggleIcon.length) {
                    $toggleIcon.css('transform', 'rotate(180deg)');
                }
            }
        }
    }

    function setActiveMenuFromUrl() {
        var currentUrl = window.location.pathname;
        var currentFullUrl = window.location.pathname + window.location.search;

        $(`.menu-link[href="${currentUrl}"], .submenu-link[href="${currentUrl}"], a.defaultURL[href="${currentUrl}"]`)
            .addClass(config.activeClass);

        $(`.menu-link[href="${currentFullUrl}"], .submenu-link[href="${currentFullUrl}"]`)
            .addClass(config.activeClass);

        expandParentGroup();
    }

    function updatePageTitle(html) {
        var titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/);
        var appName = 'Collage Admin';

        if (titleMatch && titleMatch[1]) {
            var cleanTitle = titleMatch[1].replace(/\s*[|-]\s*$/, '');
            document.title = cleanTitle + ' | ' + appName;
        }
    }

    function showLoader() {
        if ($(config.loaderSelector).length) {
            $(config.loaderSelector).fadeIn(200);
        } else {
            if (!$('#ajax-loader').length) {
                $('body').append('<div id="ajax-loader" style="display:none;position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);z-index:9999;background:rgba(0,0,0,0.7);color:white;padding:12px 20px;border-radius:8px;"><i class="fas fa-spinner fa-spin"></i> Loading...</div>');
            }
            $('#ajax-loader').fadeIn(200);
        }
    }

    function hideLoader() {
        $(config.loaderSelector).fadeOut(200);
    }

    function showError(message) {
        var errorHtml = '<div class="alert alert-danger alert-dismissible fade show position-fixed top-0 start-50 translate-middle-x mt-3" style="z-index: 9999; min-width: 300px;">' +
            '<i class="fas fa-exclamation-triangle me-2"></i>' +
            message +
            '<button type="button" class="btn-close" data-bs-dismiss="alert"></button>' +
            '</div>';

        $('body').append(errorHtml);

        setTimeout(function () {
            $('.alert').fadeOut(300, function () {
                $(this).remove();
            });
        }, 5000);
    }
});