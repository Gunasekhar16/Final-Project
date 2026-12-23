const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../app');

let mongo;

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongo) await mongo.stop();
});

afterEach(async () => {
  const collections = await mongoose.connection.db.collections();
  await Promise.all(collections.map((collection) => collection.deleteMany({})));
});

function signup(agent, overrides = {}) {
  return agent.post('/signup').type('form').send({
    username: 'ada',
    email: 'ada@example.com',
    password: 'secret123',
    ...overrides,
  });
}

describe('auth routes', () => {
  test('renders the sign-up page', async () => {
    const res = await request(app).get('/signup');
    expect(res.status).toBe(200);
    expect(res.text).toContain('Sign Up');
  });

  test('creates an account and opens the book list', async () => {
    const agent = request.agent(app);
    const res = await signup(agent);
    expect(res.status).toBe(302);
    expect(res.headers.location).toBe('/books-list');

    const books = await agent.get('/books-list');
    expect(books.status).toBe(200);
    expect(books.text).toContain('No books exist.');
  });

  test('rejects a duplicate email', async () => {
    await signup(request(app));
    const res = await signup(request(app), { username: 'ada2' });
    expect(res.status).toBe(200);
    expect(res.text).toContain('User already exists');
  });

  test('does not start a session for an unknown user', async () => {
    const agent = request.agent(app);
    const res = await agent.post('/login').type('form').send({
      email: 'missing@example.com',
      password: 'nope',
    });
    expect(res.status).toBe(200);
    expect(res.text).toContain('User not found');
    expect(res.headers.location).toBeUndefined();

    const books = await agent.get('/books-list');
    expect(books.status).toBe(302);
    expect(books.headers.location).toBe('/login');
  });

  test('does not start a session for a wrong password', async () => {
    const agent = request.agent(app);
    await signup(agent);
    await agent.get('/logout');

    const res = await agent.post('/login').type('form').send({
      email: 'ada@example.com',
      password: 'wrong-password',
    });
    expect(res.status).toBe(200);
    expect(res.text).toContain('Invalid password');

    const books = await agent.get('/books-list');
    expect(books.status).toBe(302);
    expect(books.headers.location).toBe('/login');
  });

  test('logs in an existing user', async () => {
    await signup(request(app));
    const agent = request.agent(app);
    const res = await agent.post('/login').type('form').send({
      email: 'ada@example.com',
      password: 'secret123',
    });
    expect(res.status).toBe(302);
    expect(res.headers.location).toBe('/books-list');

    const books = await agent.get('/books-list');
    expect(books.status).toBe(200);
  });

  test('logout is registered before anyone logs in', async () => {
    const res = await request(app).get('/logout');
    expect(res.status).toBe(302);
    expect(res.headers.location).toBe('/login');
  });

  test('logout ends the session', async () => {
    const agent = request.agent(app);
    await signup(agent);
    const res = await agent.get('/logout');
    expect(res.status).toBe(302);
    expect(res.headers.location).toBe('/login');

    const books = await agent.get('/books-list');
    expect(books.status).toBe(302);
    expect(books.headers.location).toBe('/login');
  });

  test('returns JSON 401 for an anonymous API request', async () => {
    const res = await request(app)
      .get('/books-list')
      .set('Accept', 'application/json');
    expect(res.status).toBe(401);
    expect(res.body).toEqual({ success: false, message: 'Unauthorized' });
  });
});

describe('book routes', () => {
  test('redirects anonymous visitors to login', async () => {
    const res = await request(app).get('/books-list');
    expect(res.status).toBe(302);
    expect(res.headers.location).toBe('/login');
  });

  test('creates, updates, and deletes a book', async () => {
    const agent = request.agent(app);
    await signup(agent, { username: 'librarian', email: 'librarian@example.com' });

    const created = await agent.post('/books-list').type('form').send({
      title: 'Dune',
      author: 'Frank Herbert',
      description: 'Arrakis',
      pageCount: 412,
      publishDate: '1965-08-01',
    });
    expect(created.status).toBe(200);
    expect(created.text).toContain('Dune');
    expect(created.text).toContain('Frank Herbert');

    const id = created.text.match(/\/books-list\/([a-f0-9]{24})/)[1];

    const view = await agent.get(`/books-list/${id}`);
    expect(view.status).toBe(200);
    expect(view.text).toContain('Arrakis');

    const edit = await agent.get(`/books-list/${id}/edit`);
    expect(edit.status).toBe(200);
    expect(edit.text).toContain('1965-08-01');

    const updated = await agent.post(`/books-list/${id}`).type('form').send({
      title: 'Dune Messiah',
      author: 'Frank Herbert',
      description: 'Sequel',
      pageCount: 256,
      publishDate: '1969-01-01',
    });
    expect(updated.status).toBe(302);
    expect(updated.headers.location).toBe('/books-list');

    const removed = await agent.post(`/books-list/${id}/delete`);
    expect(removed.status).toBe(302);

    const after = await agent.get('/books-list');
    expect(after.status).toBe(200);
    expect(after.text).toContain('No books exist.');
  });

  test('shows a validation error when the title is missing', async () => {
    const agent = request.agent(app);
    await signup(agent, { username: 'editor', email: 'editor@example.com' });
    const res = await agent.post('/books-list').type('form').send({
      title: '',
      author: 'Someone',
    });
    expect(res.status).toBe(400);
    expect(res.text).toContain('required');
  });

  test('rejects an invalid book id', async () => {
    const agent = request.agent(app);
    await signup(agent, { username: 'reader', email: 'reader@example.com' });
    const res = await agent.get('/books-list/not-a-valid-id');
    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Invalid book id');
  });
});
