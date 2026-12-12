const express = require('express');
const router = express.Router();
const Book = require('../schema/book');
const getBook = require('../middleware/getBooks');
const auth = require('../middleware/auth');

function blankToUndefined(value) {
  if (value == null || value === '') return undefined;
  return value;
}

router.get('/new', auth, (req, res) => {
  res.render('addBook', { error: null });
});

router.get('/', auth, async (req, res) => {
  try {
    const books = await Book.find();
    res.render('books', { books });
  } catch (err) {
    res.status(500).send({ success: false, message: 'Could not load books' });
  }
});

router.get('/:id', auth, getBook, (req, res) => {
  res.render('viewBook', { book: res.book });
});

router.get('/:id/edit', auth, getBook, (req, res) => {
  res.render('editBook', { book: res.book, error: null });
});

router.post('/', auth, async (req, res) => {
  const book = new Book({
    title: req.body.title,
    author: req.body.author,
    description: req.body.description,
    pageCount: blankToUndefined(req.body.pageCount),
    publishDate: blankToUndefined(req.body.publishDate),
  });

  try {
    await book.save();
    const books = await Book.find();
    res.render('books', { books });
  } catch (err) {
    res.status(400).render('addBook', { error: err.message });
  }
});

router.post('/:id', auth, getBook, async (req, res) => {
  if (req.body.title != null) {
    res.book.title = req.body.title;
  }
  if (req.body.author != null) {
    res.book.author = req.body.author;
  }
  if (req.body.description != null) {
    res.book.description = req.body.description;
  }
  if (req.body.pageCount != null && req.body.pageCount !== '') {
    res.book.pageCount = req.body.pageCount;
  }
  if (req.body.publishDate != null && req.body.publishDate !== '') {
    res.book.publishDate = req.body.publishDate;
  }

  try {
    await res.book.save();
    res.redirect('/books-list');
  } catch (err) {
    res.status(400).render('editBook', { book: res.book, error: err.message });
  }
});

router.post('/:id/delete', auth, getBook, async (req, res) => {
  try {
    await res.book.deleteOne();
    res.redirect('/books-list');
  } catch (err) {
    res.status(400).send({ success: false, message: err.message });
  }
});

module.exports = router;
