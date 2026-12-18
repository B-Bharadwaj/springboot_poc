// Content for the public Overview page, re-checked against the backend source.
const SWAGGER = { label: 'Swagger UI', href: 'http://localhost:8081/swagger-ui.html' };

export const counts = [
  { label: 'Endpoints', value: 16 },
  { label: 'Entities', value: 5 },
  { label: 'Flyway migrations', value: 7 },
  { label: 'Roles', value: 2 },
  { label: 'Profiles', value: 3 },
];

export const journey = [
  'Tomcat',
  'JWT filter',
  'Security rules',
  'DispatcherServlet',
  'Jackson',
  '@Valid',
  'Controller',
  'Service',
  'Mapper and Repository',
  'Database',
];

export const sections = [
  {
    id: 'foundation',
    title: 'Foundation',
    summary: 'The project setup and the patterns every other part builds on.',
    items: [
      {
        feature: 'Java 21, Spring Boot 4, Maven',
        what: 'Spring Boot 4.1.1 parent; starters for web MVC, data JPA, validation, security, mail, actuator and Flyway, plus jjwt and springdoc; the web starter brings embedded Tomcat.',
        where: [{ label: 'pom.xml', note: 'pom.xml' }],
      },
      {
        feature: 'Layered architecture',
        what: 'controller -> service -> repository, with DTOs and mappers between the web and the database.',
        where: [{ label: 'backend source', note: 'backend source' }],
      },
      {
        feature: 'Constructor injection, beans, IoC',
        what: 'Beans from @Service, @RestController, @Component, @Configuration with @Bean, and Spring Data repository interfaces (no @Repository needed); no field injection.',
        where: [{ label: 'backend source', note: 'backend source' }],
      },
      {
        feature: 'Lombok',
        what: 'Getters, setters, constructors and loggers (@Slf4j) generated at compile time.',
        where: [{ label: 'entities and DTOs', note: 'entities and DTOs' }],
      },
    ],
  },
  {
    id: 'rest-api',
    title: 'REST API',
    summary: '16 endpoints in 4 controllers: auth (4), products (7), orders (4) and /hello (1).',
    items: [
      {
        feature: 'Products CRUD',
        what: 'Public GET list, GET by id, search (name contains, any case) and up-to-price filter (inclusive); POST, PUT and DELETE (which archives the product) are ADMIN only.',
        where: [{ label: 'Shop', to: '/shop', public: true }, { label: 'Products', to: '/products' }, SWAGGER],
      },
      {
        feature: 'Orders',
        what: 'Place order (USER only; an ADMIN gets 403), paginated list, slow and fast demo endpoints. Every order shows two numbers: the Order ID (orders.id, the reference quoted to support) and the per-user Order no (1, 2, 3...). The list searches by Order ID for everyone (exact; a user only finds their own orders, another id gives an empty page) and by user name for admins (contains, any case), built from JPA Specifications.',
        where: [
          { label: 'Place order', to: '/order', userOnly: true },
          { label: 'Orders', to: '/orders' },
          { label: 'Demo tools', to: '/demo', adminOnly: true },
        ],
      },
      {
        feature: 'Auth',
        what: 'Register, login, forgot password and reset password.',
        where: [{ label: 'Login', to: '/login' }, { label: 'Forgot password', to: '/forgot-password' }],
      },
      {
        feature: 'HTTP status codes',
        what: '200, 201, 204, 400, 401, 403, 404, 409, 500; every endpoint except /hello returns a ResponseEntity.',
        where: [{ label: 'Demo tools (Error demos)', to: '/demo', adminOnly: true }],
      },
      {
        feature: 'Request binding',
        what: '@PathVariable, @RequestParam, @RequestBody, plus Pageable and the logged-in Authentication as method parameters.',
        where: [{ label: 'controllers', note: 'controllers' }],
      },
      {
        feature: 'DTOs and mappers',
        what: 'Request and response classes, so entities never leave the service layer; ProductMapper converts both ways, OrderMapper entity to response.',
        where: [{ label: 'dto and mapper packages', note: 'dto and mapper packages' }],
      },
    ],
  },
  {
    id: 'persistence',
    title: 'Persistence (JPA and Hibernate)',
    summary: 'Entities, relationships and queries, including the N+1 problem and its fixes.',
    items: [
      {
        feature: 'Entities',
        what: 'User, Product, Order, OrderItem and PasswordResetToken, mapped to the users, products, orders, order_items and password_reset_tokens tables.',
        where: [{ label: 'model package', note: 'model package' }],
      },
      {
        feature: 'Relationships',
        what: '@ManyToOne with @JoinColumn, @OneToMany(mappedBy), cascade, orphanRemoval, LAZY loading; order_items is its own entity because it carries quantity and unit price.',
        where: [{ label: 'Orders', to: '/orders' }],
      },
      {
        feature: 'Derived queries',
        what: 'findByNameContainingIgnoreCase (name contains, any case), findByPriceLessThanEqual (price up to, inclusive), findByEmail, existsByEmail, existsByStatusIn.',
        where: [{ label: 'Products', to: '/products' }],
      },
      {
        feature: 'Custom query',
        what: '@Query with a JPQL join fetch (findAllWithItems), plus @Modifying bulk updates for order statuses and the per-user order counter.',
        where: [{ label: 'Demo tools (Slow vs fast)', to: '/demo', adminOnly: true }],
      },
      {
        feature: 'N+1 problem',
        what: '/slow loads the orders first and then their users and items through extra queries (batch fetching groups them, but more orders still mean more queries); /fast runs 1 query with join fetch.',
        where: [{ label: 'Demo tools', to: '/demo', adminOnly: true }],
      },
      {
        feature: '@EntityGraph and batch fetching',
        what: 'Loads the user with the page of orders; default_batch_fetch_size = 10 loads lazy data in groups.',
        where: [{ label: 'backend terminal', note: 'backend terminal' }],
      },
      {
        feature: 'Pagination and sorting',
        what: 'Pageable with page, size and sort, returned in a PageResponse wrapper.',
        where: [{ label: 'Orders', to: '/orders' }],
      },
    ],
  },
  {
    id: 'transactions',
    title: 'Transactions',
    summary: 'Placing an order is all or nothing.',
    items: [
      {
        feature: 'Place order',
        what: '@Transactional: stock check, stock reduction, order and items saved together.',
        where: [{ label: 'Place order', to: '/order', userOnly: true }],
      },
      {
        feature: 'Rollback',
        what: 'Any runtime exception (such as the 409 or 404) undoes all changes, so nothing is half-saved.',
        where: [{ label: 'Place order (try an order that is too large)', to: '/order', userOnly: true }],
      },
      {
        feature: 'Price snapshot',
        what: 'Unit price copied onto each order item at order time.',
        where: [{ label: 'Orders', to: '/orders' }],
      },
      {
        feature: 'Read-only transactions',
        what: '@Transactional(readOnly = true) on the OrderService reads and on login.',
        where: [{ label: 'OrderService and AuthService', note: 'OrderService and AuthService' }],
      },
    ],
  },
  {
    id: 'database',
    title: 'Database and migrations',
    summary: 'PostgreSQL with a versioned schema.',
    items: [
      {
        feature: 'PostgreSQL',
        what: 'Real database; the schema is validated against the entities at startup (ddl-auto: validate).',
        where: [{ label: 'application.yml', note: 'application.yml' }],
      },
      {
        feature: 'Flyway migrations',
        what: '7 numbered SQL files: create tables, add the description column, add auth columns with a unique email index, lower-case emails, create the password reset tokens table, add per-user order numbers, add the active flag to products (archiving).',
        where: [{ label: 'db/migration', note: 'db/migration' }],
      },
      {
        feature: 'Per-user order numbers',
        what: 'users.order_counter is raised by an atomic UPDATE inside the placeOrder transaction (the row lock makes orders of one user queue up); the new value becomes orders.order_number, unique together with user_id. Every user starts at #1; the database id is unchanged.',
        where: [{ label: 'Orders', to: '/orders' }],
      },
      {
        feature: 'Data seeder',
        what: 'A CommandLineRunner inserts the 5 sample BlueArmor products when the products table is empty. It seeds only products: no users and no orders; users register in the app and place their own orders.',
        where: [{ label: 'DataSeeder', note: 'DataSeeder' }],
      },
    ],
  },
  {
    id: 'errors',
    title: 'Validation and error handling',
    summary: 'Bad input is rejected early, and every error has the same JSON shape.',
    items: [
      {
        feature: 'Bean Validation',
        what: '@NotNull, @NotBlank, @Size, @Positive, @Min, @Email with clear messages, switched on with @Valid, nested with List<@Valid ...>.',
        where: [{ label: 'Login (register with bad input)', to: '/login' }],
      },
      {
        feature: 'Global exception handler',
        what: 'One @RestControllerAdvice returns every error as the same JSON: timestamp, status, error, message, path, fieldErrors (only when set).',
        where: [{ label: 'Demo tools (Error demos)', to: '/demo', adminOnly: true }],
      },
      {
        feature: 'Handled cases',
        what: 'Validation 400, malformed JSON 400, bad URL type 400, invalid sort 400, wrong login 401, access denied 403, not found 404, stock conflict 409 , email taken 409, referenced record 409, unexpected 500.',
        where: [{ label: 'Demo tools', to: '/demo', adminOnly: true }],
      },
      {
        feature: 'Safe failures',
        what: 'Clients never see stack traces or database text; unexpected errors are logged with the stack trace.',
        where: [{ label: 'backend terminal', note: 'backend terminal' }],
      },
      {
        feature: "Spring's own errors keep their status",
        what: 'Unknown URL 404, wrong method 405, wrong content type 415, missing query parameter 400.',
        where: [{ label: 'GlobalExceptionHandler', note: 'GlobalExceptionHandler' }],
      },
    ],
  },
  {
    id: 'security',
    title: 'Security',
    summary: 'Stateless JWT login with roles.',
    items: [
      {
        feature: 'JWT login',
        what: 'Signed token (HS256) with email, role, issued-at and expiry; stateless, nothing stored on the server.',
        where: [{ label: 'Login', to: '/login' }],
      },
      {
        feature: 'BCrypt',
        what: 'Passwords stored only as salted hashes, checked with matches.',
        where: [{ label: 'users table', note: 'users table' }],
      },
      {
        feature: 'Security filter chain',
        what: 'JwtAuthenticationFilter reads the Bearer token on every request; SecurityConfig sets public paths (auth, docs, health and GET on products) and protects the rest. A missing or bad token on a product GET just gives the guest view.',
        where: [{ label: 'Demo tools (call with no token)', to: '/demo', adminOnly: true }],
      },
      {
        feature: '401 and 403',
        what: 'An entry point returns 401 in the standard JSON; @PreAuthorize denials become 403 in the exception handler, and an access-denied handler covers the filter chain.',
        where: [{ label: 'Demo tools', to: '/demo', adminOnly: true }],
      },
      {
        feature: 'Roles and method security',
        what: 'ADMIN or USER; @EnableMethodSecurity with @PreAuthorize: product create, update and archive and the slow and fast demo endpoints are ADMIN only (the Demo tools screen too), and placing an order is USER only, so an ADMIN gets 403: users place orders, admins manage them.',
        where: [{ label: 'Products (admin buttons)', to: '/products' }],
      },
      {
        feature: 'Stock visibility',
        what: 'The controller turns the login into a Viewer (GUEST, USER or ADMIN) and the mapper fills ProductResponse for it: guests get IN_STOCK or OUT_OF_STOCK only, users also LOW_STOCK with stockLeft, admins the exact quantity. Low means fewer than app.stock.low-threshold (5) units; absent fields are left out of the JSON.',
        where: [{ label: 'Shop', to: '/shop', public: true }, { label: 'Products', to: '/products' }],
      },
      {
        feature: 'Ownership',
        what: 'An order belongs to the logged-in user taken from the token, and a USER only sees their own orders.',
        where: [{ label: 'Orders', to: '/orders' }],
      },
      {
        feature: 'Hardening',
        what: 'Same message for wrong email or wrong password, a dummy-hash check so both take similar time, password max 72, unique lower-cased email, secrets kept out of Git.',
        where: [{ label: 'AuthService', note: 'AuthService' }],
      },
      {
        feature: 'Password reset by email (SMTP)',
        what: 'Forgot password always answers the same 200 and emails a one-time link through JavaMailSender; the token is stored only as a SHA-256 hash, expires after 15 minutes, and older links stop working.',
        where: [{ label: 'Forgot password', to: '/forgot-password' }],
      },
    ],
  },
  {
    id: 'configuration',
    title: 'Configuration and operations',
    summary: 'Settings per environment, logging and health.',
    items: [
      {
        feature: 'Profiles',
        what: 'dev, prod and a git-ignored local profile; secrets come from environment variables or the local file.',
        where: [{ label: 'application-*.yml', note: 'application-*.yml' }],
      },
      {
        feature: 'Typed configuration',
        what: '@ConfigurationProperties record for app.greeting, app.jwt (secret, expiration), app.reset (link lifetime, frontend URL), app.stock (low-stock threshold) and app.orders (status ages, check interval, checked at startup), found by @ConfigurationPropertiesScan.',
        where: [{ label: 'AppProperties', note: 'AppProperties' }],
      },
      {
        feature: 'Logging',
        what: 'SLF4J levels per profile; in dev, SQL is printed and a [REQ] and [RES] line wraps every request.',
        where: [{ label: 'backend terminal', note: 'backend terminal' }],
      },
      {
        feature: 'Automatic order status updates',
        what: 'A TaskScheduler timer starts after a placed order commits (or at startup if orders are still in progress), runs every check interval (dev 15 s, prod 60 s) and moves orders by age, PLACED to SHIPPED to DELIVERED, with two bulk JPQL updates (dev 1 and 2 minutes, prod 10 and 20). It cancels itself when no order is PLACED or SHIPPED, so nothing runs while idle.',
        where: [{ label: 'Orders', to: '/orders' }, { label: 'backend terminal', note: 'backend terminal' }],
      },
      {
        feature: 'open-in-view disabled',
        what: 'Lazy loading only inside transactions.',
        where: [{ label: 'application.yml', note: 'application.yml' }],
      },
      {
        feature: 'Actuator',
        what: 'Public health endpoint.',
        where: [{ label: '/actuator/health', href: 'http://localhost:8081/actuator/health' }],
      },
    ],
  },
  {
    id: 'api-docs',
    title: 'API documentation',
    summary: 'Generated, browsable API docs.',
    items: [
      {
        feature: 'OpenAPI and Swagger UI',
        what: 'Generated docs for every endpoint (springdoc).',
        where: [SWAGGER],
      },
      {
        feature: 'Documentation annotations',
        what: '@Tag, @Operation, @ApiResponse, @Schema.',
        where: [{ label: 'controllers and DTOs', note: 'controllers and DTOs' }],
      },
      {
        feature: 'Bearer auth in Swagger',
        what: 'An Authorize button sends the token (@SecurityScheme and @SecurityRequirement).',
        where: [SWAGGER],
      },
      {
        feature: 'Docs off in prod',
        what: 'Swagger UI and the /v3/api-docs JSON are disabled in the prod profile.',
        where: [{ label: 'application-prod.yml', note: 'application-prod.yml' }],
      },
    ],
  },
  {
    id: 'internals',
    title: 'Spring Boot internals understood',
    summary: 'What Spring Boot does on its own, and how to see it.',
    items: [
      {
        feature: 'Auto-configuration',
        what: 'The condition report shows why Tomcat, the DataSource, Flyway, Hibernate and Jackson start on their own; UserDetailsServiceAutoConfiguration is excluded on purpose (no default user or generated password).',
        where: [{ label: '--debug', note: '--debug' }],
      },
      {
        feature: 'Request journey',
        what: 'See the Request journey strip above the sections.',
        where: [{ label: 'this page', note: 'this page' }],
      },
    ],
  },
  {
    id: 'not-implemented',
    title: 'Not implemented yet',
    summary: 'Future work, listed honestly.',
    items: [
      {
        feature: 'Docker',
        what: 'No Dockerfile or compose file yet; the app and PostgreSQL run directly on the machine.',
        where: [{ label: 'roadmap', note: 'roadmap' }],
      },
      {
        feature: 'Refresh tokens',
        what: 'A login token simply expires after 60 minutes and the user signs in again.',
        where: [{ label: 'roadmap', note: 'roadmap' }],
      },
      {
        feature: 'Caching',
        what: 'Every read goes to the database; no cache layer.',
        where: [{ label: 'roadmap', note: 'roadmap' }],
      },
      {
        feature: 'Async events and a message broker',
        what: 'Placing an order, sending a reset email and status updates run synchronously in-process; no @Async, no application events of our own (only the startup ApplicationReadyEvent is listened to), no queues or broker.',
        where: [{ label: 'roadmap', note: 'roadmap' }],
      },
      {
        feature: 'Tests written by hand',
        what: 'The project has automated tests in src/test (7 test classes), but writing tests by hand is still to do as a learning step.',
        where: [{ label: 'roadmap', note: 'roadmap' }],
      },
    ],
  },
];
