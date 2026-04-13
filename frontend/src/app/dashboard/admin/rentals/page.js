'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { rentalsAPI } from '@/lib/api';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Navbar from '../../../components/Navbar';

export default function MonitoringRentalsPage() {
  const { user, loading: authLoading } = useAuth();
  const [rentals, setRentals] = useState([]);
  const [filteredRentals, setFilteredRentals] = useState([]);
  const [activeTab, setActiveTab] = useState('semua');
  const [loading, setLoading] = useState(true);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedRental, setSelectedRental] = useState(null);
  const router = useRouter();

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login');
    } else if (user && user.role !== 'admin') {
      router.push('/dashboard');
    } else if (user && user.role === 'admin') {
      fetchRentals();
    }
  }, [user, authLoading]);

  useEffect(() => {
    filterRentals();
  }, [activeTab, rentals]);

  const fetchRentals = async () => {
    try {
      setLoading(true);
      const res = await rentalsAPI.getAll();
      setRentals(res.data.data);
    } catch (error) {
      console.error('Error fetching rentals:', error);
    } finally {
      setLoading(false);
    }
  };

  const filterRentals = () => {
    if (activeTab === 'semua') {
      setFilteredRentals(rentals);
    } else {
      setFilteredRentals(rentals.filter(r => r.status === activeTab));
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  };

  const getStatusBadge = (status) => {
    const badges = {
      dipinjam: { bg: 'bg-yellow-100 dark:bg-yellow-900/30', text: 'text-yellow-800 dark:text-yellow-400', label: 'Dipinjam' },
      terlambat: { bg: 'bg-red-100 dark:bg-red-900/30', text: 'text-red-800 dark:text-red-400', label: 'Terlambat' },
      dikembalikan: { bg: 'bg-green-100 dark:bg-green-900/30', text: 'text-green-800 dark:text-green-400', label: 'Dikembalikan' },
    };

    const badge = badges[status] || badges.dipinjam;

    return (
      <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${badge.bg} ${badge.text}`}>
        {badge.label}
      </span>
    );
  };

  const openDetailModal = (rental) => {
    setSelectedRental(rental);
    setShowDetailModal(true);
  };

  const closeDetailModal = () => {
    setShowDetailModal(false);
    setSelectedRental(null);
  };

  const calculateLateDays = (rental) => {
    if (rental.status === 'dikembalikan' && rental.actualReturnDate && rental.returnDueDate) {
      const dueDate = new Date(rental.returnDueDate);
      const returnDate = new Date(rental.actualReturnDate);
      const diffTime = returnDate - dueDate;
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      return diffDays > 0 ? diffDays : 0;
    } else if (rental.status === 'terlambat') {
      const dueDate = new Date(rental.returnDueDate);
      const today = new Date();
      const diffTime = today - dueDate;
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      return diffDays > 0 ? diffDays : 0;
    }
    return 0;
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-900">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-slate-600 dark:text-slate-400">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user || user.role !== 'admin') return null;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 pb-20 md:pb-0">
      <Navbar />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8 animate-fade-in-down">
          <div className="flex items-center gap-2 mb-2">
            <Link 
              href="/dashboard/admin"
              className="text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300 transition-colors"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </Link>
            <h2 className="text-3xl font-bold text-slate-800 dark:text-white">Monitoring Peminjaman</h2>
          </div>
          <p className="text-slate-600 dark:text-slate-400">Pantau semua aktivitas peminjaman</p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-white dark:bg-slate-800 rounded-xl shadow-md p-6 border-l-4 border-blue-500 animate-fade-in-up stagger-1">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-500 dark:text-slate-400 text-sm font-medium">Total Peminjaman</p>
                <p className="text-3xl font-bold text-slate-800 dark:text-white mt-2">{rentals.length}</p>
              </div>
              <div className="bg-blue-100 dark:bg-blue-900/30 p-3 rounded-full">
                <svg className="w-8 h-8 text-blue-600 dark:text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-800 rounded-xl shadow-md p-6 border-l-4 border-yellow-500 animate-fade-in-up stagger-2">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-500 dark:text-slate-400 text-sm font-medium">Dipinjam</p>
                <p className="text-3xl font-bold text-slate-800 dark:text-white mt-2">
                  {rentals.filter(r => r.status === 'dipinjam').length}
                </p>
              </div>
              <div className="bg-yellow-100 dark:bg-yellow-900/30 p-3 rounded-full">
                <svg className="w-8 h-8 text-yellow-600 dark:text-yellow-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-800 rounded-xl shadow-md p-6 border-l-4 border-red-500 animate-fade-in-up stagger-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-500 dark:text-slate-400 text-sm font-medium">Terlambat</p>
                <p className="text-3xl font-bold text-slate-800 dark:text-white mt-2">
                  {rentals.filter(r => r.status === 'terlambat').length}
                </p>
              </div>
              <div className="bg-red-100 dark:bg-red-900/30 p-3 rounded-full">
                <svg className="w-8 h-8 text-red-600 dark:text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-800 rounded-xl shadow-md p-6 border-l-4 border-green-500 animate-fade-in-up stagger-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-500 dark:text-slate-400 text-sm font-medium">Dikembalikan</p>
                <p className="text-3xl font-bold text-slate-800 dark:text-white mt-2">
                  {rentals.filter(r => r.status === 'dikembalikan').length}
                </p>
              </div>
              <div className="bg-green-100 dark:bg-green-900/30 p-3 rounded-full">
                <svg className="w-8 h-8 text-green-600 dark:text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
            </div>
          </div>
        </div>

        {/* Tabs Filter */}
        <div className="bg-white dark:bg-slate-800 rounded-xl shadow-md mb-6 animate-fade-in-up stagger-5">
          <div className="border-b border-slate-200 dark:border-slate-700">
            <nav className="flex overflow-x-auto">
              <button
                onClick={() => setActiveTab('semua')}
                className={`px-6 py-4 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
                  activeTab === 'semua'
                    ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                    : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600'
                }`}
              >
                Semua ({rentals.length})
              </button>
              <button
                onClick={() => setActiveTab('dipinjam')}
                className={`px-6 py-4 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
                  activeTab === 'dipinjam'
                    ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                    : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600'
                }`}
              >
                Dipinjam ({rentals.filter(r => r.status === 'dipinjam').length})
              </button>
              <button
                onClick={() => setActiveTab('terlambat')}
                className={`px-6 py-4 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
                  activeTab === 'terlambat'
                    ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                    : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600'
                }`}
              >
                Terlambat ({rentals.filter(r => r.status === 'terlambat').length})
              </button>
              <button
                onClick={() => setActiveTab('dikembalikan')}
                className={`px-6 py-4 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
                  activeTab === 'dikembalikan'
                    ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                    : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600'
                }`}
              >
                Dikembalikan ({rentals.filter(r => r.status === 'dikembalikan').length})
              </button>
            </nav>
          </div>
        </div>

        {/* Table */}
        <div className="bg-white dark:bg-slate-800 rounded-xl shadow-md overflow-hidden animate-fade-in-up stagger-6">
          {filteredRentals.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <svg className="w-16 h-16 text-slate-300 dark:text-slate-600 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              <p className="text-slate-500 dark:text-slate-400 text-lg font-medium">Tidak ada peminjaman</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-700">
                <thead className="bg-slate-50 dark:bg-slate-900">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                      No
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                      User
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                      Alat
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                      Jumlah
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                      Tanggal Pinjam
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                      Tanggal Kembali
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                      Aksi
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white dark:bg-slate-800 divide-y divide-slate-200 dark:divide-slate-700">
                  {filteredRentals.map((rental, index) => (
                    <tr key={rental._id} className="hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500 dark:text-slate-400">
                        {index + 1}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className="flex-shrink-0 h-8 w-8">
                            <div className="h-8 w-8 rounded-full bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center text-white text-xs font-semibold">
                              {rental.user?.name?.charAt(0).toUpperCase() || 'U'}
                            </div>
                          </div>
                          <div className="ml-3">
                            <div className="text-sm font-medium text-slate-900 dark:text-white">
                              {rental.user?.name || 'N/A'}
                            </div>
                            <div className="text-xs text-slate-500 dark:text-slate-400">
                              {rental.user?.email || '-'}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-slate-900 dark:text-white">{rental.tool?.name || 'N/A'}</div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">{rental.tool?.category?.name || '-'}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500 dark:text-slate-400">
                        {rental.quantity}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500 dark:text-slate-400">
                        {formatDate(rental.borrowDate)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500 dark:text-slate-400">
                        <div>{formatDate(rental.returnDueDate)}</div>
                        {rental.actualReturnDate && (
                          <div className="text-xs text-slate-400 dark:text-slate-500 mt-1">
                            Kembali: {formatDate(rental.actualReturnDate)}
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {getStatusBadge(rental.status)}
                        {rental.status === 'terlambat' && (
                          <div className="text-xs text-red-600 dark:text-red-400 mt-1 font-medium">
                            {calculateLateDays(rental)} hari
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <button
                          onClick={() => openDetailModal(rental)}
                          className="text-blue-600 dark:text-blue-400 hover:text-blue-900 dark:hover:text-blue-300 transition-colors"
                        >
                          Detail
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Modal Detail */}
      {showDetailModal && selectedRental && (
        <div className="fixed inset-0 bg-black bg-opacity-50 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white dark:bg-slate-800 rounded-2xl max-w-2xl w-full p-8 my-8 max-h-[90vh] overflow-y-auto shadow-2xl animate-scale-in">
            {/* Modal Header */}
            <div className="flex justify-between items-start mb-6">
              <div>
                <h3 className="text-2xl font-bold text-slate-800 dark:text-white mb-1">Detail Peminjaman</h3>
                <p className="text-sm text-slate-500 dark:text-slate-400">ID: {selectedRental._id}</p>
              </div>
              <button 
                onClick={closeDetailModal} 
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors p-1"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Content */}
            <div className="space-y-5">
              {/* User */}
              <div className="bg-slate-50 dark:bg-slate-900 p-4 rounded-lg">
                <p className="text-sm text-slate-500 dark:text-slate-400 mb-1">User</p>
                <p className="text-lg font-semibold text-slate-800 dark:text-white">{selectedRental.user?.name}</p>
                <p className="text-sm text-slate-600 dark:text-slate-400">{selectedRental.user?.email}</p>
              </div>

              {/* Alat */}
              <div className="bg-slate-50 dark:bg-slate-900 p-4 rounded-lg">
                <p className="text-sm text-slate-500 dark:text-slate-400 mb-1">Alat</p>
                <p className="text-lg font-semibold text-slate-800 dark:text-white">{selectedRental.tool?.name}</p>
                <p className="text-sm text-slate-600 dark:text-slate-400">{selectedRental.tool?.category?.name}</p>
              </div>

              {/* Jumlah */}
              <div className="bg-slate-50 dark:bg-slate-900 p-4 rounded-lg">
                <p className="text-sm text-slate-500 dark:text-slate-400 mb-1">Jumlah</p>
                <p className="text-lg font-semibold text-slate-800 dark:text-white">{selectedRental.quantity} unit</p>
              </div>

              {/* Tanggal */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-slate-50 dark:bg-slate-900 p-4 rounded-lg">
                  <p className="text-sm text-slate-500 dark:text-slate-400 mb-1">Tanggal Pinjam</p>
                  <p className="text-sm font-medium text-slate-800 dark:text-white">{formatDate(selectedRental.borrowDate)}</p>
                </div>
                <div className="bg-slate-50 dark:bg-slate-900 p-4 rounded-lg">
                  <p className="text-sm text-slate-500 dark:text-slate-400 mb-1">Tanggal Kembali</p>
                  <p className="text-sm font-medium text-slate-800 dark:text-white">{formatDate(selectedRental.returnDueDate)}</p>
                </div>
              </div>

              {/* Actual Return */}
              {selectedRental.actualReturnDate && (
                <div className="bg-green-50 dark:bg-green-900/20 p-4 rounded-lg border border-green-200 dark:border-green-800">
                  <p className="text-sm text-green-700 dark:text-green-400 mb-1">Dikembalikan Pada</p>
                  <p className="text-sm font-medium text-green-800 dark:text-green-300">{formatDate(selectedRental.actualReturnDate)}</p>
                </div>
              )}

              {/* Status */}
              <div className="bg-slate-50 dark:bg-slate-900 p-4 rounded-lg">
                <p className="text-sm text-slate-500 dark:text-slate-400 mb-2">Status</p>
                {getStatusBadge(selectedRental.status)}
              </div>

              {/* Foto Pinjam */}
              {selectedRental.borrowPhoto?.url && (
                <div>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mb-2">Foto Saat Pinjam</p>
                  <img
                    src={selectedRental.borrowPhoto.url}
                    alt="Foto Peminjaman"
                    className="w-full h-64 object-cover rounded-lg border-2 border-slate-300 dark:border-slate-600"
                  />
                </div>
              )}

              {/* Foto Return */}
              {selectedRental.returnPhoto?.url && (
                <div>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mb-2">Foto Saat Pengembalian</p>
                  <img
                    src={selectedRental.returnPhoto.url}
                    alt="Foto Pengembalian"
                    className="w-full h-64 object-cover rounded-lg border-2 border-slate-300 dark:border-slate-600"
                  />
                </div>
              )}

              {/* Late Days */}
              {calculateLateDays(selectedRental) > 0 && (
                <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
                  <div className="flex items-start">
                    <svg className="w-5 h-5 text-red-600 dark:text-red-400 mr-2 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                    </svg>
                    <div>
                      <p className="text-sm text-red-800 dark:text-red-400 font-semibold">
                        Terlambat: {calculateLateDays(selectedRental)} hari
                      </p>
                      <p className="text-sm text-red-600 dark:text-red-400 mt-1">
                        Denda: Rp {(calculateLateDays(selectedRental) * 10000).toLocaleString('id-ID')}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Catatan */}
              {selectedRental.notes && (
                <div className="bg-slate-50 dark:bg-slate-900 p-4 rounded-lg">
                  <p className="text-sm text-slate-500 dark:text-slate-400 mb-2">Catatan</p>
                  <p className="text-sm text-slate-800 dark:text-slate-300">{selectedRental.notes}</p>
                </div>
              )}
            </div>

            {/* Button */}
            <div className="mt-6 pt-6 border-t border-slate-200 dark:border-slate-700">
              <button
                onClick={closeDetailModal}
                className="w-full bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-300 py-3 rounded-lg font-semibold hover:bg-slate-300 dark:hover:bg-slate-600 transition-all"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}