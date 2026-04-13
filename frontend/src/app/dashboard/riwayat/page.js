'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { rentalsAPI } from '@/lib/api';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Navbar from '../../components/Navbar';

export default function RiwayatPage() {
  const { user, loading: authLoading } = useAuth();
  const [rentals, setRentals] = useState([]);
  const [filteredRentals, setFilteredRentals] = useState([]);
  const [activeTab, setActiveTab] = useState('semua');
  const [loading, setLoading] = useState(true);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedRental, setSelectedRental] = useState(null);
  const [showReturnModal, setShowReturnModal] = useState(false);
  const [returnPhoto, setReturnPhoto] = useState(null);
  const [returnPhotoPreview, setReturnPhotoPreview] = useState(null);
  const [returnPhotoError, setReturnPhotoError] = useState('');
  const [returnLoading, setReturnLoading] = useState(false);
  const [returnError, setReturnError] = useState('');
  const [returnSuccess, setReturnSuccess] = useState(false);
  const router = useRouter();

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login');
    } else if (user) {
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
      month: 'long',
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

  const openReturnModal = (rental) => {
    setSelectedRental(rental);
    setShowReturnModal(true);
    setReturnPhoto(null);
    setReturnPhotoPreview(null);
    setReturnPhotoError('');
    setReturnError('');
    setReturnSuccess(false);
  };

  const closeReturnModal = () => {
    setShowReturnModal(false);
    setSelectedRental(null);
    setReturnPhoto(null);
    setReturnPhotoPreview(null);
    setReturnPhotoError('');
    setReturnError('');
    setReturnSuccess(false);
  };

  const handleReturnPhotoChange = (e) => {
    const file = e.target.files[0];
    setReturnPhotoError('');

    if (!file) {
      setReturnPhoto(null);
      setReturnPhotoPreview(null);
      return;
    }

    const validTypes = ['image/jpeg', 'image/jpg', 'image/png'];
    if (!validTypes.includes(file.type)) {
      setReturnPhotoError('File harus berupa gambar (JPG, JPEG, PNG)');
      setReturnPhoto(null);
      setReturnPhotoPreview(null);
      return;
    }

    const maxSize = 5 * 1024 * 1024;
    if (file.size > maxSize) {
      setReturnPhotoError('Ukuran file maksimal 5MB');
      setReturnPhoto(null);
      setReturnPhotoPreview(null);
      return;
    }

    setReturnPhoto(file);

    const reader = new FileReader();
    reader.onloadend = () => {
      setReturnPhotoPreview(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const removeReturnPhoto = () => {
    setReturnPhoto(null);
    setReturnPhotoPreview(null);
    setReturnPhotoError('');
    const fileInput = document.getElementById('return-photo');
    if (fileInput) fileInput.value = '';
  };

  const handleReturnSubmit = async (e) => {
    e.preventDefault();
    setReturnError('');
    setReturnPhotoError('');
    setReturnSuccess(false);

    if (!returnPhoto) {
      setReturnPhotoError('Foto dokumentasi pengembalian wajib diupload');
      return;
    }

    try {
      setReturnLoading(true);

      const formData = new FormData();
      formData.append('photo', returnPhoto);

      await rentalsAPI.returnRental(selectedRental._id, formData);

      setReturnSuccess(true);
      setReturnError('');
      
      setTimeout(() => {
        closeReturnModal();
        fetchRentals();
      }, 1500);
    } catch (error) {
      setReturnError(error.response?.data?.message || 'Gagal mengembalikan alat');
      setReturnSuccess(false);
    } finally {
      setReturnLoading(false);
    }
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

  if (!user) return null;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 pb-20 md:pb-0">
      <Navbar />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8 animate-fade-in-down">
          <h2 className="text-3xl font-bold text-slate-800 dark:text-white mb-2">
            Riwayat Peminjaman
          </h2>
          <p className="text-slate-600 dark:text-slate-400">
            Lihat semua riwayat peminjaman Anda
          </p>
        </div>

        {/* Tabs Filter */}
        <div className="bg-white dark:bg-slate-800 rounded-xl shadow-md mb-6 animate-fade-in-up stagger-1">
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
                onClick={() => setActiveTab('dikembalikan')}
                className={`px-6 py-4 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
                  activeTab === 'dikembalikan'
                    ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                    : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600'
                }`}
              >
                Dikembalikan ({rentals.filter(r => r.status === 'dikembalikan').length})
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
            </nav>
          </div>
        </div>

        {/* Table */}
        <div className="bg-white dark:bg-slate-800 rounded-xl shadow-md overflow-hidden animate-fade-in-up stagger-2">
          {filteredRentals.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <svg className="w-16 h-16 text-slate-300 dark:text-slate-600 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              <p className="text-slate-500 dark:text-slate-400 text-lg mb-4 font-medium">Tidak ada riwayat peminjaman</p>
              <Link
                href="/dashboard/katalog"
                className="inline-block bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white px-6 py-2 rounded-lg transition-all shadow-md hover:shadow-lg"
              >
                Pinjam Alat Sekarang
              </Link>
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
                      Alat
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                      Kategori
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
                        <div className="text-sm font-medium text-slate-900 dark:text-white">
                          {rental.tool?.name || 'N/A'}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-400">
                          {rental.tool?.category?.name || 'N/A'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500 dark:text-slate-400">
                        {rental.quantity}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500 dark:text-slate-400">
                        {formatDate(rental.borrowDate)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500 dark:text-slate-400">
                        {formatDate(rental.returnDueDate)}
                        {rental.actualReturnDate && (
                          <div className="text-xs text-slate-400 dark:text-slate-500 mt-1">
                            Dikembalikan: {formatDate(rental.actualReturnDate)}
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {getStatusBadge(rental.status)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                        <button
                          onClick={() => openDetailModal(rental)}
                          className="text-blue-600 dark:text-blue-400 hover:text-blue-900 dark:hover:text-blue-300 transition-colors"
                        >
                          Detail
                        </button>
                        {(rental.status === 'dipinjam' || rental.status === 'terlambat') && (
                          <button
                            onClick={() => openReturnModal(rental)}
                            className="text-green-600 dark:text-green-400 hover:text-green-900 dark:hover:text-green-300 transition-colors"
                          >
                            Kembalikan
                          </button>
                        )}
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
          <div className="bg-white dark:bg-slate-800 rounded-2xl max-w-2xl w-full my-8 max-h-[90vh] overflow-y-auto shadow-2xl animate-scale-in">
            <div className="p-8">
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

                {/* Actual Return Date */}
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

              {/* Action Buttons */}
              <div className="mt-6 flex space-x-3">
                <button
                  onClick={closeDetailModal}
                  className="flex-1 bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-300 py-3 rounded-lg font-semibold hover:bg-slate-300 dark:hover:bg-slate-600 transition-all"
                >
                  Tutup
                </button>
                {(selectedRental.status === 'dipinjam' || selectedRental.status === 'terlambat') && (
                  <button
                    onClick={() => {
                      closeDetailModal();
                      openReturnModal(selectedRental);
                    }}
                    className="flex-1 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white py-3 rounded-lg font-semibold transition-all shadow-md hover:shadow-lg"
                  >
                    Kembalikan Alat
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Return */}
      {showReturnModal && selectedRental && (
        <div className="fixed inset-0 bg-black bg-opacity-50 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white dark:bg-slate-800 rounded-2xl max-w-lg w-full my-8 max-h-[90vh] overflow-y-auto shadow-2xl animate-scale-in">
            <div className="p-8">
              {/* Modal Header */}
              <div className="flex justify-between items-start mb-6">
                <div>
                  <h3 className="text-2xl font-bold text-slate-800 dark:text-white mb-1">Kembalikan Alat</h3>
                  <p className="text-slate-600 dark:text-slate-400">{selectedRental.tool?.name}</p>
                </div>
                <button 
                  onClick={closeReturnModal} 
                  className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors p-1"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              {/* Info */}
              <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4 mb-6">
                <p className="text-sm text-blue-800 dark:text-blue-400 mb-2">
                  <span className="font-semibold">Jumlah:</span> {selectedRental.quantity} unit
                </p>
                <p className="text-sm text-blue-800 dark:text-blue-400">
                  <span className="font-semibold">Batas Pengembalian:</span> {formatDate(selectedRental.returnDueDate)}
                </p>
              </div>

              {/* Error Message */}
              {returnError && (
                <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 px-4 py-3 rounded-lg mb-4 animate-fade-in-up">
                  <div className="flex items-center">
                    <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                    </svg>
                    {returnError}
                  </div>
                </div>
              )}

              {/* Success Message */}
              {returnSuccess && (
                <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 text-green-700 dark:text-green-400 px-4 py-3 rounded-lg mb-4 animate-fade-in-up">
                  <div className="flex items-center">
                    <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                    </svg>
                    Alat berhasil dikembalikan!
                  </div>
                </div>
              )}

              {/* Form */}
              <form onSubmit={handleReturnSubmit} className="space-y-5">
                {/* Upload Foto Return */}
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                    Foto Dokumentasi Pengembalian <span className="text-red-500">*</span>
                  </label>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
                    Upload foto Anda bersama alat yang dikembalikan. Max 5MB (JPG, PNG)
                  </p>

                  {returnPhotoPreview ? (
                    <div className="mb-3">
                      <div className="relative inline-block w-full">
                        <img
                          src={returnPhotoPreview}
                          alt="Preview"
                          className="w-full h-48 object-cover rounded-lg border-2 border-slate-300 dark:border-slate-600"
                        />
                        <button
                          type="button"
                          onClick={removeReturnPhoto}
                          className="absolute top-2 right-2 bg-red-500 text-white p-2 rounded-full hover:bg-red-600 transition-all shadow-lg"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                          </svg>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="border-2 border-dashed border-slate-300 dark:border-slate-600 rounded-lg p-6 text-center bg-slate-50 dark:bg-slate-700/50">
                      <svg className="w-10 h-10 text-slate-400 dark:text-slate-500 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                      <p className="text-slate-600 dark:text-slate-400 text-sm mb-2">Belum ada foto</p>
                      <label className="cursor-pointer">
                        <span className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg inline-block text-sm font-medium transition-all">
                          Pilih Foto
                        </span>
                        <input
                          id="return-photo"
                          type="file"
                          accept="image/jpeg,image/jpg,image/png"
                          onChange={handleReturnPhotoChange}
                          className="hidden"
                        />
                      </label>
                    </div>
                  )}

                  {returnPhotoError && (
                    <p className="text-red-500 dark:text-red-400 text-sm mt-2 flex items-center">
                      <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                      </svg>
                      {returnPhotoError}
                    </p>
                  )}
                </div>

                {/* Buttons */}
                <div className="flex space-x-3 mt-6">
                  <button
                    type="button"
                    onClick={closeReturnModal}
                    disabled={returnLoading}
                    className="flex-1 bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-300 py-3 rounded-lg font-semibold hover:bg-slate-300 dark:hover:bg-slate-600 transition-all disabled:opacity-50"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={returnLoading}
                    className="flex-1 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white py-3 rounded-lg font-semibold transition-all shadow-md hover:shadow-lg disabled:bg-slate-400 disabled:cursor-not-allowed"
                  >
                    {returnLoading ? (
                      <div className="flex items-center justify-center">
                        <svg className="animate-spin h-5 w-5 mr-2" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                        </svg>
                        Mengirim...
                      </div>
                    ) : 'Kembalikan Alat'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}