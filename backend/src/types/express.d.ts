declare global {
  namespace Express {
    interface Request {
      User?: User;
    }
  }
}
