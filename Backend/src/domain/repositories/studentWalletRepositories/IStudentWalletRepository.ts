import { StudentWallet } from "../../entities/StudentWallet";

export interface IStudentWalletRepository {
  // ============================================
  // CREATE WALLET
  // ============================================

  create(wallet: StudentWallet): Promise<StudentWallet>;

  // ============================================
  // FIND WALLET BY ID
  // ============================================

  findById(
    walletId: string,
  ): Promise<StudentWallet | null>;

  // ============================================
  // FIND WALLET BY USER ID
  // ============================================

  findByUserId(
    userId: string,
  ): Promise<StudentWallet | null>;

  // ============================================
  // GET OR CREATE WALLET
  // ============================================

  getOrCreate(
    userId: string,
  ): Promise<StudentWallet>;
}