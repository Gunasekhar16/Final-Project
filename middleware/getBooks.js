const Book = require('../schema/book');

async function getBook(req, res, next) {
  try {
    const book = await Book.findById(req.params.id);
    if (!book) {
      return res.status(404).send({ success: false, message: 'Cannot find book' });
    }
    res.book = book;
    return next();
  } catch (err) {
    return res.status(400).send({ success: false, message: 'Invalid book id' });
  }
}

module.exports = getBook;
