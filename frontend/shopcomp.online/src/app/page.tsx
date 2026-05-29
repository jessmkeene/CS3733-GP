'use client';
import React, { FormEvent } from 'react';
import styles from './page.module.css';
import axios from 'axios'
import { Constant } from './model'

const instance = axios.create({
    baseURL: 'https://rlvpkvlhb8.execute-api.us-east-1.amazonaws.com/prod'
});

function Toast({ message, type, onClose }: { message: string; type: 'success' | 'error' | 'info'; onClose: () => void }) {
  React.useEffect(() => {
    const timer = setTimeout(() => {
      onClose();
    }, 5000);
    return () => clearTimeout(timer);
  }, [onClose]);

  return (
    <div className={`${styles.toast} ${styles[`toast${type.charAt(0).toUpperCase()}${type.slice(1)}`]}`}>
      <span>{message}</span>
      <button onClick={onClose} className={styles.toastClose}>×</button>
    </div>
  );
}

export default function Home() {
  const [constants, setConstants] = React.useState(undefined)
  const [isLoggedIn, setIsLoggedIn] = React.useState(false)
  const [isAdminLoggedIn, setIsAdminLoggedIn] = React.useState(false)
  const [currentUsername, setCurrentUsername] = React.useState('')
  const [adminPassword, setAdminPassword] = React.useState('')
  
  const [toasts, setToasts] = React.useState<Array<{id: number; message: string; type: 'success' | 'error' | 'info'}>>([])
  
  const [showListModal, setShowListModal] = React.useState(false)
  const [currentListId, setCurrentListId] = React.useState(null)
  const [currentListName, setCurrentListName] = React.useState('')
  const [listItems, setListItems] = React.useState<any[]>([])
  
  const [showReceiptModal, setShowReceiptModal] = React.useState(false)
  const [currentReceiptId, setCurrentReceiptId] = React.useState(null)
  const [receiptItems, setReceiptItems] = React.useState<any[]>([])
  
  const [storeChainsData, setStoreChainsData] = React.useState<any[]>([])
  const [allChains, setAllChains] = React.useState<any[]>([])
  const [allStores, setAllStores] = React.useState<any[]>([])
  const [selectedChainForReceipt, setSelectedChainForReceipt] = React.useState<string>('')
  const [filteredStoresForReceipt, setFilteredStoresForReceipt] = React.useState<any[]>([])
  
  const [showReceiptHistory, setShowReceiptHistory] = React.useState(false)
  const [receiptHistoryData, setReceiptHistoryData] = React.useState<any>(null)
  
  const [showReportModal, setShowReportModal] = React.useState(false)
  const [reportData, setReportData] = React.useState<any>(null)
  
  const [showSearchModal, setShowSearchModal] = React.useState(false)
  const [searchResults, setSearchResults] = React.useState<any>(null)
  
  const [showOptionsModal, setShowOptionsModal] = React.useState(false)
  const [optionsData, setOptionsData] = React.useState<any>(null)
  
  const [activeTab, setActiveTab] = React.useState<'lists' | 'receipts' | 'stores' | 'admin'>('receipts')
  
  const receiptImageInput = React.useRef<HTMLInputElement | null>(null)
  const [selectedReceiptImage, setSelectedReceiptImage] = React.useState<File | null>(null)
  const [isAnalyzingReceipt, setIsAnalyzingReceipt] = React.useState(false)

  const [showStoreChainsSection, setShowStoreChainsSection] = React.useState(false)
  const [showSalesReportModal, setShowSalesReportModal] = React.useState(false)
  const [salesReportData, setSalesReportData] = React.useState<any>(null)
  const [showAdminDashboard, setShowAdminDashboard] = React.useState(false)
  const [adminDashboardData, setAdminDashboardData] = React.useState<any>(null)

  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'info') => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, message, type }]);
  };

  const removeToast = (id: number) => {
    setToasts(prev => prev.filter(toast => toast.id !== id));
  };

  React.useEffect(() => {
    if (isLoggedIn || isAdminLoggedIn) {
      fetchAvailableStores()
      fetchChainsAndStores()
    }
  }, [isLoggedIn, isAdminLoggedIn])

  React.useEffect(() => {
    if (isAdminLoggedIn) {
      setActiveTab('admin')
    } else if (isLoggedIn) {
      setActiveTab('receipts')
    }
  }, [isLoggedIn, isAdminLoggedIn])

  // Filter stores when chain selection changes
  React.useEffect(() => {
    if (selectedChainForReceipt) {
      const selectedChain = allChains.find(c => c.chain_name === selectedChainForReceipt)
      if (selectedChain) {
        const storesForChain = allStores.filter(s => s.chain_id === selectedChain.chain_id)
        setFilteredStoresForReceipt(storesForChain)
      } else {
        setFilteredStoresForReceipt([])
      }
    } else {
      setFilteredStoresForReceipt([])
    }
  }, [selectedChainForReceipt, allChains, allStores])

  function fetchChainsAndStores() {
    // Fetch all chains
    instance.post('/get-chain-list-helper', {})
    .then(function(response) {
      let status = response.data.statusCode
      let resultComp = response.data.body
      
      if (typeof resultComp === 'string') {
        resultComp = JSON.parse(resultComp)
      }
      
      if (status == 200 && resultComp.chains) {
        setAllChains(resultComp.chains)
      }
    })
    .catch(function(error) {
      console.error('Error fetching chains:', error)
    })

    // Fetch all stores
    instance.post('/get-store-list-helper', {})
    .then(function(response) {
      let status = response.data.statusCode
      let resultComp = response.data.body
      
      if (typeof resultComp === 'string') {
        resultComp = JSON.parse(resultComp)
      }
      
      if (status == 200 && resultComp.stores) {
        setAllStores(resultComp.stores)
      }
    })
    .catch(function(error) {
      console.error('Error fetching stores:', error)
    })
  }

  function fetchAvailableStores() {
  instance.post('/get-chain-list-helper', { includeStores: true, includeStoreCount: true })
  .then(function(response) {
    let status = response.data.statusCode
    let resultComp = response.data.body
    
    if (typeof resultComp === 'string') {
      resultComp = JSON.parse(resultComp)
    }
    
    if (status == 200 && resultComp.chains) {
      setStoreChainsData(resultComp.chains)
    }
  })
  .catch(function(error) {
    console.error('Error fetching stores:', error)
  })
}


  function fetchReceiptItems() {
    if (!currentReceiptId) return;
    
    instance.post('/get-receipt-item-helper', {
      receiptId: currentReceiptId
    })
    .then(function(response) {
      let status = response.data.statusCode
      let resultComp = response.data.body
      
      if (typeof resultComp === 'string') {
        resultComp = JSON.parse(resultComp)
      }
      
      if (status == 200 && resultComp.items) {
        setReceiptItems(resultComp.items)
      }
    })
    .catch(function(error) {
      console.error('Error fetching receipt items:', error)
    })
  }

  function checkAuthStatus(response: any) {
    let resultComp = response.data.body
    if (typeof resultComp === 'string' && resultComp.includes('not logged in')) {
      setIsLoggedIn(false)
      setIsAdminLoggedIn(false)
      showToast('Session expired. Please log in again.', 'error')
      return false
    }
    if (typeof resultComp === 'object' && (resultComp.error === 'Shopper not logged in' || resultComp.error === 'Admin not Logged In')) {
      setIsLoggedIn(false)
      setIsAdminLoggedIn(false)
      showToast('Session expired. Please log in again.', 'error')
      return false
    }
    return true
  }

  function editReceiptItemDirect(itemName: string, itemPrice: number, itemQuantity: number) {
    const oldNameInput = document.getElementById("modalOldItemName") as HTMLInputElement
    const newNameInput = document.getElementById("modalNewItemName") as HTMLInputElement
    const newPriceInput = document.getElementById("modalNewItemPrice") as HTMLInputElement
    const newQtyInput = document.getElementById("modalNewItemQuantity") as HTMLInputElement
    
    if (oldNameInput) oldNameInput.value = itemName
    if (newNameInput) newNameInput.value = itemName
    if (newPriceInput) newPriceInput.value = itemPrice.toString()
    if (newQtyInput) newQtyInput.value = itemQuantity.toString()
  }

  function removeReceiptItemDirect(itemName: string) {
    if (!confirm(`Remove "${itemName}" from receipt?`)) return;
    
    instance.post('/remove-from-receipt', {
      "receiptId": currentReceiptId,
      "itemName": itemName
    })
    .then(function(response) {
      checkAuthStatus(response)
      let status = response.data.statusCode
      let resultComp = response.data.body
      
      if (typeof resultComp === 'string') {
        resultComp = JSON.parse(resultComp)
      }
      
      if (status == 200) {
        showToast('Item removed successfully', 'success')
        fetchReceiptItems()
      } else {
        showToast(resultComp.message || 'Failed to remove item', 'error')
      }
    })
    .catch(function(error) {
      showToast('Error removing item', 'error')
    })
  }

  function removeListItemDirect(itemName: string) {
    if (!confirm(`Remove "${itemName}" from list?`)) return;
    
    instance.post('/remove-item-from-list', {
      "listId": currentListId,
      "itemName": itemName
    })
    .then(function(response) {
      checkAuthStatus(response)
      let status = response.data.statusCode
      let resultComp = response.data.body
      
      if (typeof resultComp === 'string') {
        resultComp = JSON.parse(resultComp)
      }
      
      if (status == 200) {
        showToast('Item removed from list', 'success')
        setListItems(prevItems => prevItems.filter(item => item.item_name !== itemName))
      } else {
        showToast(resultComp.message || 'Failed to remove item', 'error')
      }
    })
    .catch(function(error) {
      showToast('Error removing item', 'error')
    })
  }

  function requireShopperAuth(callback: Function) {
    if (!isLoggedIn) {
      showToast('Please log in first', 'error')
      return
    }
    callback()
  }

  function requireAdminAuth(callback: Function) {
    if (!isAdminLoggedIn) {
      showToast('Admin access required', 'error')
      return
    }
    callback()
  }

  function handleRegister () {
    let username = document.getElementById('username') as HTMLInputElement
    let password = document.getElementById('password') as HTMLInputElement
    
    if (!username || !password || !username.value.trim() || !password.value.trim()) {
      showToast('Please fill in all fields', 'error')
      return
    }
    
    instance.post('/register-account', { 'username': username.value, 'password': password.value })
      .then(function (response) {
        let status = response.data.statusCode
        let resultComp = response.data.body

        if (status == 200) {
          showToast('Account created successfully! Welcome to ShopComp', 'success')
          setIsLoggedIn(true)
          setCurrentUsername(username.value)
          username.value = ''
          password.value = ''
        } else {
          showToast(resultComp.message || 'Registration failed', 'error')
        }
      })
      .catch(function (error) {
        showToast('Registration failed', 'error')
      })
  }

  function handleLogin () {
    let username = document.getElementById('username') as HTMLInputElement
    let password = document.getElementById('password') as HTMLInputElement
  
    if (!username || !password || !username.value.trim() || !password.value.trim()) {
      showToast('Please fill in all fields', 'error')
      return
    }
    
    instance.post('/login-to-account', { "username": username.value, "password": password.value })
      .then(function (response) {
        let status = response.data.statusCode
        let resultComp = response.data.body

        if (status == 200) {
          showToast(`Welcome back, ${username.value}!`, 'success')
          setIsLoggedIn(true)
          setCurrentUsername(username.value)
          username.value = ''
          password.value = ''
          fetchAvailableStores()
          fetchChainsAndStores()
        } else {
          showToast(resultComp.message || 'Invalid credentials', 'error')
          setIsLoggedIn(false)
        }
      })
      .catch(function(error) {
        showToast('Login failed. Please check your credentials.', 'error')
        setIsLoggedIn(false)
      })
  }

  function handleLogout () {
    setIsLoggedIn(false)
    setIsAdminLoggedIn(false)
    setCurrentUsername('')
    setShowReceiptHistory(false)
    showToast('Logged out successfully', 'info')
  }

  function handleReportActivity () {
    requireShopperAuth(() => {
      let period = document.querySelector('input[name="activityPeriod"]:checked') as HTMLInputElement
      
      if (!period) {
        showToast('Please select a time period', 'error')
        return
      }

      instance.post('/review-activity', {
        username: currentUsername,
        period: period.value
      })
      .then(function (response){
        checkAuthStatus(response)
        let status = response.data.statusCode
        let resultComp = response.data.body
        
        if (typeof resultComp === 'string') {
          resultComp = JSON.parse(resultComp)
        }

        if (status == 200){
          setReportData({ period: period.value, data: resultComp })
          setShowReportModal(true)
        } else {
          showToast('Failed to generate report', 'error')
        }
      })
      .catch(function (error) {
        showToast('Error generating report', 'error')
      })
    })
  }

  function handleReviewReceiptHistory () {
    requireShopperAuth(() => {
      instance.post('/review-history', {
        accountUsername: currentUsername
      })
      .then(function (response) {
        checkAuthStatus(response)
        let status = response.data.statusCode
        let resultComp = response.data.body
        
        if (typeof resultComp === 'string') {
          resultComp = JSON.parse(resultComp)
        }

        if (status == 200) {
          setReceiptHistoryData(resultComp)
          setShowReceiptHistory(true)
        } else {
          showToast('Failed to load receipt history', 'error')
        }
      })
      .catch(function (error) {
        showToast('Error loading receipt history', 'error')
      })
    })
  }

  function handleSearchPurchases () {
    requireShopperAuth(() => { 
      let itemName = document.getElementById('searchItemName') as HTMLInputElement
      if (!itemName || !itemName.value.trim()) {
        showToast('Please enter an item to search', 'error')
        return
      }
      
      instance.post('/search-recent-purchases', {
        "username": currentUsername,
        "itemName": itemName.value
      })
      .then(function (response) {
        checkAuthStatus(response)
        let status = response.data.statusCode
        let resultComp = response.data.body

        if (status == 200) {
          setSearchResults(resultComp)
          itemName.value = ''
        } else {
          showToast('No results found', 'info')
        }
      })
      .catch(function (error) {
        showToast('Search failed', 'error')
      })
    })
  }

  function handleCreateReceipt () {
    requireShopperAuth(() => {
      const storeDropdown = document.getElementById('receiptStoreDropdown') as HTMLSelectElement;
      const receiptDate = document.getElementById('receiptDate') as HTMLInputElement;
      
      if (!storeDropdown || !receiptDate || !storeDropdown.value || !receiptDate.value) {
        showToast('Please select a chain, store, and date', 'error')
        return
      }

      const storeId = parseInt(storeDropdown.value)

      instance.post("/create-receipt", {
        "username": currentUsername, 
        "storeId": storeId,
        "receiptDate": receiptDate.value,
        "totalAmount": 0
      })
      .then(function(response) {
        checkAuthStatus(response)
        let status = response.data.statusCode
        let resultComp = response.data.body
        
        if (typeof resultComp === 'string') {
          resultComp = JSON.parse(resultComp)
        }
        
        if (status == 200) {
          showToast('Receipt created successfully!', 'success')
          setCurrentReceiptId(resultComp.receiptId)
          setReceiptItems([])
          setShowReceiptModal(true)
          setSelectedChainForReceipt('')
          receiptDate.value = ''
        } else {
          showToast(resultComp.message || 'Failed to create receipt', 'error')
        }
      })
      .catch(function (error){
        showToast('Error creating receipt', 'error')
      })
    })
  }

  function addItemToReceiptModal () {
    let itemName = document.getElementById("modalReceiptItemName") as HTMLInputElement
    let itemPrice = document.getElementById("modalReceiptItemPrice") as HTMLInputElement
    let itemQuantity = document.getElementById("modalReceiptItemQuantity") as HTMLInputElement
    
    if (!itemName || !itemPrice || !itemQuantity || !itemName.value.trim() || !itemPrice.value || !itemQuantity.value) {
      showToast('Please fill in all fields', 'error')
      return
    }

    instance.post('/add-to-receipt', {
      "receiptId": currentReceiptId,
      "itemName": itemName.value, 
      "itemPrice": parseFloat(itemPrice.value),
      "itemQuantity": parseInt(itemQuantity.value)
    })
    .then(function(response) {
      checkAuthStatus(response)
      let status = response.data.statusCode
      let resultComp = response.data.body 
      
      if (typeof resultComp === 'string') {
        resultComp = JSON.parse(resultComp)
      }

      if (status == 200) {
        showToast('Item added to receipt', 'success')
        itemName.value = ''
        itemPrice.value = ''
        itemQuantity.value = ''
        fetchReceiptItems()
      } else {
        showToast(resultComp.message || 'Failed to add item', 'error')
      }
    })
    .catch(function(error) {
      showToast('Error adding item', 'error')
    })
  }

  function editItemInReceiptModal () {
    let oldItemName = document.getElementById("modalOldItemName") as HTMLInputElement
    let newItemName = document.getElementById("modalNewItemName") as HTMLInputElement
    let newItemPrice = document.getElementById("modalNewItemPrice") as HTMLInputElement
    let newItemQuantity = document.getElementById("modalNewItemQuantity") as HTMLInputElement
    
    if (!oldItemName || !newItemName || !newItemPrice || !newItemQuantity || !oldItemName.value.trim() || !newItemName.value.trim() || !newItemPrice.value || !newItemQuantity.value) {
      showToast('Please fill in all fields', 'error')
      return
    }

    instance.post('/edit-receipt-item', {
      "receiptId": currentReceiptId,
      "oldItemName": oldItemName.value,
      "newItemName": newItemName.value,
      "newItemPrice": parseFloat(newItemPrice.value),
      "newItemQuantity": parseInt(newItemQuantity.value)
    })
    .then(function(response) {
      checkAuthStatus(response)
      let status = response.data.statusCode
      let resultComp = response.data.body 
      
      if (typeof resultComp === 'string') {
        resultComp = JSON.parse(resultComp)
      }

      if (status == 200) {
        showToast('Item updated successfully', 'success')
        oldItemName.value = ''
        newItemName.value = ''
        newItemPrice.value = ''
        newItemQuantity.value = ''
        fetchReceiptItems()
      } else {
        showToast(resultComp.message || 'Failed to update item', 'error')
      }
    })
    .catch(function(error) {
      showToast('Error updating item', 'error')
    })
  }

  function submitReceiptModal () {
    instance.post('/submit-receipt', {
      "receiptId": currentReceiptId
    })
    .then(function(response) {
      checkAuthStatus(response)
      let status = response.data.statusCode
      let resultComp = response.data.body
      
      if (typeof resultComp === 'string') {
        resultComp = JSON.parse(resultComp)
      }
      
      if (status == 200) {
        showToast('Receipt submitted successfully!', 'success')
        setShowReceiptModal(false)
      } else {
        showToast(resultComp.message || 'Failed to submit receipt', 'error')
      }
    })
    .catch(function(error) {
      showToast('Error submitting receipt', 'error')
    })
  }

  const onReceiptImageButtonClick = () => {
    if (receiptImageInput.current) {
      receiptImageInput.current.click()
    }
  }

  const handleReceiptImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) {
      setSelectedReceiptImage(file)
    }
  }

  function analyzeReceiptModal () {
  requireShopperAuth(() => {

    if (!selectedReceiptImage) {
      showToast('Please select a receipt image first', 'error')
      return
    }

    if (!currentReceiptId) {
      showToast('Please open or create a receipt first', 'error')
      return
    }

    setIsAnalyzingReceipt(true)
    showToast('Analyzing receipt with AI...', 'info')

    const reader = new FileReader()

    reader.onload = function () {
      const dataUrl = reader.result

      fetch('/api/vision', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ image: dataUrl })
      })
      .then(response => response.json().then(data => ({
        ok: response.ok,
        data
      })))
      .then(({ ok, data }) => {

        if (!ok) {
          throw new Error(data.error || 'Failed to process receipt')
        }

        let receiptData
        try {
          const jsonMatch = data.summary.match(/\{[\s\S]*\}/)
          receiptData = jsonMatch ? JSON.parse(jsonMatch[0]) : { summary: data.summary }
        } catch {
          receiptData = { summary: data.summary }
        }

        if (!receiptData.items || !Array.isArray(receiptData.items)) {
          showToast('AI analysis complete, but no items found', 'info')
          return
        }

        const addItemPromises = receiptData.items.map((item: any) => {
          if (!item.name || !item.price) return null

          return instance.post('/add-to-receipt', {
            receiptId: currentReceiptId,
            itemName: item.name,
            itemPrice: parseFloat(item.price),
            itemQuantity: parseInt(item.quantity) || 1
          })
        }).filter(Boolean)

        return Promise.all(addItemPromises).then(() => {
          showToast(`✨ AI added ${receiptData.items.length} items to receipt!`, 'success')
          fetchReceiptItems()
        })
      })
      .catch(error => {
        console.error('Receipt analysis error:', error)
        showToast(error.message || 'Failed to analyze receipt', 'error')
      })
      .finally(() => {
        setIsAnalyzingReceipt(false)
        setSelectedReceiptImage(null)
        if (receiptImageInput.current) {
          receiptImageInput.current.value = ''
        }
      })
    }

    reader.onerror = function () {
      showToast('Failed to read receipt image', 'error')
      setIsAnalyzingReceipt(false)
    }

    reader.readAsDataURL(selectedReceiptImage)
  })
}

  function handleCreateList () {
    requireShopperAuth(() => {
      const listName = document.getElementById('listName') as HTMLInputElement;
      if (!listName || !listName.value.trim()) {
        showToast('Please enter a list name', 'error')
        return
      }
      
      instance.post("/create-list", {"listName":listName.value, "username":currentUsername})
      .then(function(response) {
        checkAuthStatus(response)
        let status=response.data.statusCode
        let resultComp = response.data.body
        
        if (typeof resultComp === 'string') {
          resultComp = JSON.parse(resultComp)
        }
        
        if (status == 200) {
          showToast('Shopping list created!', 'success')
          setCurrentListId(resultComp.listId)
          setCurrentListName(listName.value)
          setListItems([])
          setShowListModal(true)
          listName.value = ''
        } else {
          showToast(resultComp.message || 'Failed to create list', 'error')
        }
      }).catch(function (error){
        showToast('Error creating list', 'error')
      })
    })
  }

  function addItemToListModal () {
    let itemName = document.getElementById("modalListItemName") as HTMLInputElement
    let itemQuantity = document.getElementById("modalListItemQuantity") as HTMLInputElement
    
    if (!itemName || !itemQuantity || !itemName.value.trim() || !itemQuantity.value) {
      showToast('Please enter item name and quantity', 'error')
      return
    }
    
    instance.post('/add-item-to-list', {
      "listId": currentListId,
      "itemName": itemName.value,
      "itemQuantity": parseInt(itemQuantity.value)
    })
    .then(function(response) {
      checkAuthStatus(response)
      let status = response.data.statusCode
      let resultComp = response.data.body 
      
      if (typeof resultComp === 'string') {
        resultComp = JSON.parse(resultComp)
      }

      if (status == 200) {
        showToast('Item added to list', 'success')
        setListItems(prevItems => [...prevItems, {
          item_name: itemName.value,
          estimated_quantity: parseInt(itemQuantity.value)
        }])
        itemName.value = ''
        itemQuantity.value = ''
      } else {
        showToast(resultComp.message || 'Failed to add item', 'error')
      }
    })
    .catch(function(error) {
      showToast('Error adding item', 'error')
    })
  }

  function getListOptionsModal () {
    instance.post('/options-for-shopping-list', {
      listId: currentListId
    })
    .then(function(response) {
      checkAuthStatus(response)
      let status = response.data.statusCode
      let resultComp = response.data.body
      
      if (typeof resultComp === 'string') {
        resultComp = JSON.parse(resultComp)
      }
      
      if (status == 200) {
        setOptionsData(resultComp)
        setShowOptionsModal(true)
      } else {
        showToast('Failed to compute options', 'error')
      }
    })
    .catch(function(error) {
      showToast('Error computing options', 'error')
    })
  }

  function addChain () {
    requireShopperAuth(() => {
      let chainName = document.getElementById("chainName") as HTMLInputElement
      let chainURL = document.getElementById("chainURL") as HTMLInputElement

      if (!chainName || !chainURL || !chainName.value.trim() || !chainURL.value.trim()) {
        showToast('Please fill in all fields', 'error')
        return
      }
      
      instance.post('/create-store-chain', {
        "chainName": chainName.value,
        "chainUrl": chainURL.value,
        "username": currentUsername
      })
      .then(function(response) {
        let status = response.data.statusCode
        let resultComp = response.data.body
        if (status == 200) {
          showToast('Store chain added successfully', 'success')
          chainName.value = ''
          chainURL.value = ''
          fetchAvailableStores()
          fetchChainsAndStores()
        } else {
          showToast(resultComp.message || 'Failed to add chain', 'error')
        }
      }).catch(function (error) {
        showToast('Error adding chain', 'error')
      })
    })
  }

  function addStoreToChain () {
    requireShopperAuth(() => {
      let chainName = document.getElementById("storeChainName") as HTMLInputElement
      let storeAddress = document.getElementById("storeAddress") as HTMLInputElement

      if (!chainName || !chainName.value.trim() || !storeAddress || !storeAddress.value.trim()) {
        showToast('Please enter chain name and store address', 'error')
        return
      }

      instance.post('/add-store-to-chain', {
        "chainName": chainName.value,
        "storeAddress": storeAddress.value,
        "storeCreatedBy": currentUsername
      })
      .then(function(response) {
        let status = response.data.statusCode
        let resultComp = response.data.body
        
        if (typeof resultComp === 'string') {
          resultComp = JSON.parse(resultComp)
        }
        
        if (status == 200) {
          showToast('Store added successfully', 'success')
          chainName.value = ''
          storeAddress.value = ''
          fetchAvailableStores()
          fetchChainsAndStores()
        } else {
          showToast(resultComp.message || 'Failed to add store', 'error')
        }
      }).catch(function (error) {
        showToast('Error adding store', 'error')
      })
    })
  }

  function handleViewStoreChains () {
    setShowStoreChainsSection(!showStoreChainsSection)
  }

  function handleLoginAdministrator () {
    let password = document.getElementById('adminPassword') as HTMLInputElement
    if (!password || !password.value.trim()) {
      showToast('Please enter admin password', 'error')
      return
    }
    
    const passwordValue = password.value
    
    instance.post('/admin-login', {"password": passwordValue})
      .then(function(response) {
        let status = response.data.statusCode
        let resultComp = response.data.body
        if (status == 200) {
          showToast('Admin access granted', 'success')
          setIsAdminLoggedIn(true)
          setAdminPassword(passwordValue)
          password.value = ''
        } else {
          showToast('Invalid admin password', 'error')
          setIsAdminLoggedIn(false)
        }
      })
      .catch(function(error) {
        showToast('Admin login failed', 'error')
        setIsAdminLoggedIn(false)
      })
  }

  function removeStoreChain () {
  requireAdminAuth(() => {
    let chainName = document.getElementById("chainNameToRemove") as HTMLInputElement
    
    if (!chainName || !chainName.value.trim()) {
      showToast('Please enter chain name', 'error')
      return
    }

    // Use the enhanced helper with store counts
    instance.post('/get-chain-list-helper', { 
      chainName: chainName.value,
      includeStoreCount: true 
    })
    .then(function(response) {
      let status = response.data.statusCode
      let resultComp = response.data.body
      
      if (typeof resultComp === 'string') {
        resultComp = JSON.parse(resultComp)
      }

      if (status == 200 && resultComp.chain) {
        const chain = resultComp.chain
        
        // Check if chain has stores
        if (chain.store_count > 0) {
          showToast(`Cannot remove chain "${chainName.value}" - it has ${chain.store_count} store(s). Remove stores first.`, 'error')
          return
        }

        // Remove the chain
        instance.post('/remove-store-chain', {"chainId": chain.chain_id})
        .then(function(removeResponse) {
          checkAuthStatus(removeResponse)
          let removeStatus = removeResponse.data.statusCode
          let removeResultComp = removeResponse.data.body
          
          if (typeof removeResultComp === 'string') {
            removeResultComp = JSON.parse(removeResultComp)
          }
          
          if (removeStatus == 200) {
            showToast(`Chain "${chainName.value}" removed successfully`, 'success')
            chainName.value = ''
            fetchAvailableStores()
            fetchChainsAndStores()
          } else {
            showToast(removeResultComp.message || 'Failed to remove chain', 'error')
          }
        })
        .catch(function(error) {
          showToast('Error removing chain', 'error')
        })
      } else {
        showToast(`Chain "${chainName.value}" not found`, 'error')
      }
    })
    .catch(function(error) {
      showToast('Error finding chain', 'error')
    })
  })
}

  function removeStore () {
    requireAdminAuth(() => {
      let storeAddress = document.getElementById("storeAddressToRemove") as HTMLInputElement
      let chainName = document.getElementById("chainNameForStore") as HTMLInputElement
      
      if (!storeAddress || !storeAddress.value.trim() || !chainName || !chainName.value.trim()) {
        showToast('Please enter both chain name and store address', 'error')
        return
      }

      // Get the store list
      instance.post('/get-store-list-helper', {})
      .then(function(response) {
        let status = response.data.statusCode
        let resultComp = response.data.body
        
        if (typeof resultComp === 'string') {
          resultComp = JSON.parse(resultComp)
        }

        if (status == 200 && resultComp.stores) {
          // Find matching store by address and chain
          const matchingStore = resultComp.stores.find((s: any) => {
            const chain = allChains.find((c: any) => c.chain_id === s.chain_id)
            return chain && 
                   chain.chain_name.toLowerCase() === chainName.value.toLowerCase() &&
                   s.store_address.toLowerCase() === storeAddress.value.toLowerCase()
          })

          if (matchingStore) {
            // Remove the store
            instance.post('/remove-store', {"storeId": matchingStore.store_id})
            .then(function(removeResponse) {
              checkAuthStatus(removeResponse)
              let removeStatus = removeResponse.data.statusCode
              let removeResultComp = removeResponse.data.body
              
              if (typeof removeResultComp === 'string') {
                removeResultComp = JSON.parse(removeResultComp)
              }
              
              if (removeStatus == 200) {
                showToast(`Store at "${storeAddress.value}" removed successfully`, 'success')
                storeAddress.value = ''
                chainName.value = ''
                fetchAvailableStores()
                fetchChainsAndStores()
              } else {
                showToast(removeResultComp.message || 'Failed to remove store', 'error')
              }
            })
            .catch(function(error) {
              showToast('Error removing store', 'error')
            })
          } else {
            showToast(`Store not found: "${chainName.value}" at "${storeAddress.value}"`, 'error')
          }
        } else {
          showToast('Failed to retrieve store list', 'error')
        }
      })
      .catch(function(error) {
        showToast('Error finding store', 'error')
      })
    })
  }

function handleStoreChainSalesReport () {
  requireAdminAuth(() => {
      let adminPassword = 'AdminPassword123!'
    instance.post('/store-chain-sales-report', {adminPassword: adminPassword})
    .then(function(response) {
      let status = response.data.statusCode
      let resultComp = response.data.body
      
      if (typeof resultComp === 'string') {
        resultComp = JSON.parse(resultComp)
      }

      if (status == 200 && resultComp.report) {
        setSalesReportData(resultComp.report)
        setShowSalesReportModal(true)
      } else {
        showToast('Failed to generate sales report', 'error')
      }
    })
    .catch(function(error) {
      console.error('Sales report error:', error)
      showToast('Error generating sales report', 'error')
    })
  })
}

  function handleViewAdminDashboard () {
    requireAdminAuth(() => {
      Promise.all([
        instance.post('/get-chain-list-helper', {}),
        instance.post('/get-store-list-helper', {})
      ])
      .then(function([chainsResponse, storesResponse]) {
        let chainsResult = chainsResponse.data.body
        let storesResult = storesResponse.data.body

        if (typeof chainsResult === 'string') {
          chainsResult = JSON.parse(chainsResult)
        }
        if (typeof storesResult === 'string') {
          storesResult = JSON.parse(storesResult)
        }

        const dashboardData = {
          totalChains: chainsResult.chains?.length || 0,
          totalStores: storesResult.stores?.length || 0,
          chains: chainsResult.chains || [],
          stores: storesResult.stores || []
        }

        setAdminDashboardData(dashboardData)
        setShowAdminDashboard(true)
      })
      .catch(function(error) {
        showToast('Error loading admin dashboard', 'error')
      })
    })
  }

  if (!isLoggedIn && !isAdminLoggedIn) {
    return (
      <div className={styles.landingPage}>
        <div className={styles.toastContainer}>
          {toasts.map(toast => (
            <Toast key={toast.id} message={toast.message} type={toast.type} onClose={() => removeToast(toast.id)} />
          ))}
        </div>
        
        <div className={styles.landingHero}>
          <div className={styles.landingContent}>
            <h1 className={styles.landingTitle}>ShopComp</h1>
          </div>

          <div className={styles.authContainer}>
            <div className={styles.authCard}>
              <h2>Get Started</h2>
              <input type="text" id="username" placeholder="Username" className={styles.authInput} />
              <input type="password" id="password" placeholder="Password" className={styles.authInput} />
              <div className={styles.authButtons}>
                <button className={`${styles.btn} ${styles.btnPrimary}`} onClick={handleLogin}>Log In</button>
                <button className={`${styles.btn} ${styles.btnSecondary}`} onClick={handleRegister}>Sign Up</button>
              </div>
              
              <div className={styles.adminLink}>
                <input type="password" id="adminPassword" placeholder="Admin Password" className={styles.authInput} style={{marginTop: '20px'}} />
                <button className={`${styles.btn} ${styles.btnGhost}`} onClick={handleLoginAdministrator}>Admin Access</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className={styles.app}>
      <div className={styles.toastContainer}>
        {toasts.map(toast => (
          <Toast key={toast.id} message={toast.message} type={toast.type} onClose={() => removeToast(toast.id)} />
        ))}
      </div>

      <header className={styles.header}>
        <div className={styles.headerContent}>
          <h1 className={styles.logo}>ShopComp</h1>
          <div className={styles.userInfo}>
            <span className={styles.username}>{isAdminLoggedIn ? 'Admin' : currentUsername}</span>
            {isAdminLoggedIn && <span className={styles.adminBadge}>Administrator</span>}
            <button className={`${styles.btn} ${styles.btnGhost}`} onClick={handleLogout}>
              Logout
            </button>
          </div>
        </div>
      </header>

      {/* Only show tabs for regular users, not admins */}
      {!isAdminLoggedIn && (
        <nav className={styles.nav}>
          <button 
            className={`${styles.navBtn} ${activeTab === 'receipts' ? styles.navBtnActive : ''}`}
            onClick={() => setActiveTab('receipts')}
          >
            Receipts
          </button>
          <button 
            className={`${styles.navBtn} ${activeTab === 'lists' ? styles.navBtnActive : ''}`}
            onClick={() => setActiveTab('lists')}
          >
            Lists
          </button>
          <button 
            className={`${styles.navBtn} ${activeTab === 'stores' ? styles.navBtnActive : ''}`}
            onClick={() => setActiveTab('stores')}
          >
            Stores
          </button>
        </nav>
      )}

      <main className={styles.mainContent}>
        
        {activeTab === 'receipts' && !isAdminLoggedIn && (
          <div className={styles.tabContent}>
            <div className={styles.pageHeader}>
              <h2>Receipt Management</h2>
              <p>Track your purchases and analyze spending</p>
            </div>

            <div className={styles.actionCards}>
              <div className={styles.card}>
                <h3>New Receipt</h3>
                <p>Add a new purchase receipt</p>
                
                <select 
                  className={styles.input}
                  value={selectedChainForReceipt}
                  onChange={(e) => setSelectedChainForReceipt(e.target.value)}
                >
                  <option value="">Select chain...</option>
                  {allChains.map((chain) => (
                    <option key={chain.chain_id} value={chain.chain_name}>
                      {chain.chain_name}
                    </option>
                  ))}
                </select>

                <select 
                  id="receiptStoreDropdown"
                  className={styles.input}
                  disabled={!selectedChainForReceipt}
                >
                  <option value="">Select store location...</option>
                  {filteredStoresForReceipt.map((store) => (
                    <option key={store.store_id} value={store.store_id}>
                      {store.store_address}
                    </option>
                  ))}
                </select>

                <input type="date" id="receiptDate" className={styles.input} />
                <button className={`${styles.btn} ${styles.btnPrimary}`} onClick={handleCreateReceipt}>
                  Create Receipt
                </button>
              </div>

              <div className={styles.card}>
                <h3>View History</h3>
                <p>Review all past receipts</p>
                <button className={`${styles.btn} ${styles.btnSecondary}`} onClick={handleReviewReceiptHistory}>
                  View Receipt History
                </button>
              </div>

              <div className={styles.card}>
                <h3>Spending Report</h3>
                <p>Analyze your purchase patterns</p>
                <div className={styles.radioGroup}>
                  <label><input type="radio" name="activityPeriod" value="daily" /> Daily</label>
                  <label><input type="radio" name="activityPeriod" value="weekly" /> Weekly</label>
                  <label><input type="radio" name="activityPeriod" value="monthly" /> Monthly</label>
                </div>
                <button className={`${styles.btn} ${styles.btnSecondary}`} onClick={handleReportActivity}>
                  Generate Report
                </button>
              </div>

              <div className={styles.card}>
                <h3>Search Purchases</h3>
                <p>Find past item purchases</p>
                <input type="text" id="searchItemName" placeholder="Item name" className={styles.input} />
                <button className={`${styles.btn} ${styles.btnSecondary}`} onClick={handleSearchPurchases}>
                  Search
                </button>
              </div>
            </div>

            {searchResults && (
              <div className={styles.resultsPanel}>
                <div className={styles.resultsPanelHeader}>
                  <h3>Search Results</h3>
                  <button onClick={() => setSearchResults(null)} className={styles.closeBtn}>×</button>
                </div>
                <pre className={styles.jsonDisplay}>{JSON.stringify(searchResults, null, 2)}</pre>
              </div>
            )}
          </div>
        )}

        {activeTab === 'lists' && !isAdminLoggedIn && (
          <div className={styles.tabContent}>
            <div className={styles.pageHeader}>
              <h2>Shopping Lists</h2>
              <p>Create lists and find optimal shopping locations</p>
            </div>

            <div className={styles.actionCards}>
              <div className={styles.card}>
                <h3>Create New List</h3>
                <p>Start a new shopping list</p>
                <input type="text" id="listName" placeholder="List name (e.g., Weekly Groceries)" className={styles.input} />
                <button className={`${styles.btn} ${styles.btnPrimary}`} onClick={handleCreateList}>
                  Create List
                </button>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'stores' && !isAdminLoggedIn && (
          <div className={styles.tabContent}>
            <div className={styles.pageHeader}>
              <h2>Store Management</h2>
              <p>Manage chains and store locations</p>
            </div>

            <div className={styles.actionCards}>
              <div className={styles.card}>
                <h3>View Store Chains</h3>
                <p>List all store chains and their locations</p>
                <button className={`${styles.btn} ${styles.btnPrimary}`} onClick={handleViewStoreChains}>
                  {showStoreChainsSection ? 'Hide' : 'Show'} All Chains & Locations
                </button>
              </div>

              <div className={styles.card}>
                <h3>Add Store Chain</h3>
                <p>Create a new retail chain</p>
                <input type="text" id="chainName" placeholder="Chain name (e.g., Walmart)" className={styles.input} />
                <input type="text" id="chainURL" placeholder="Website URL" className={styles.input} />
                <button className={`${styles.btn} ${styles.btnPrimary}`} onClick={addChain}>
                  Add Chain
                </button>
              </div>

              <div className={styles.card}>
                <h3>Add Store Location</h3>
                <p>Add a store to an existing chain</p>
                <input type="text" id="storeChainName" placeholder="Chain name (must exist)" className={styles.input} />
                <input type="text" id="storeAddress" placeholder="Store address" className={styles.input} />
                <button className={`${styles.btn} ${styles.btnPrimary}`} onClick={addStoreToChain}>
                  Add Store
                </button>
              </div>
            </div>

            {showStoreChainsSection && (
              <div className={styles.storeChainsSection}>
                <h2>All Store Chains & Locations</h2>
                {storeChainsData.length === 0 ? (
                  <div className={styles.emptyState}>
                    <p>No store chains yet. Add your first chain above!</p>
                  </div>
                ) : (
                  <div className={styles.chainsGrid}>
                    {storeChainsData.map((chain: any) => (
                      <div key={chain.chain_id} className={styles.chainCard}>
                        <div className={styles.chainHeader}>
                          <h3>{chain.chain_name}</h3>
                          <span className={styles.chainId}>ID: {chain.chain_id}</span>
                        </div>
                        <div className={styles.chainInfo}>
                          <p><strong>Website:</strong> {chain.chain_url || 'N/A'}</p>
                          <p><strong>Created by:</strong> {chain.created_by}</p>
                        </div>
                        
                        {chain.stores && chain.stores.length > 0 ? (
                          <div className={styles.storesSection}>
                            <h4>Locations ({chain.stores.length})</h4>
                            <div className={styles.storesList}>
                              {chain.stores.map((store: any) => (
                                <div key={store.store_id} className={styles.storeLocationCard}>
                                  <div className={styles.storeLocationInfo}>
                                    <strong>{store.store_address}</strong>
                                    <span className={styles.storeIdBadge}>Store ID: {store.store_id}</span>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        ) : (
                          <div className={styles.noStores}>
                            <p>No locations yet for this chain</p>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Admin Dashboard - Only visible for admins */}
        {isAdminLoggedIn && (
          <div className={styles.tabContent}>
            <div className={styles.pageHeader}>
              <h2>Admin Dashboard</h2>
              <p>System administration and management</p>
            </div>

            <div className={styles.actionCards}>
              <div className={styles.card}>
                <h3>View Dashboard</h3>
                <p>View system overview and statistics</p>
                <button className={`${styles.btn} ${styles.btnPrimary}`} onClick={handleViewAdminDashboard}>
                  View Admin Dashboard
                </button>
              </div>

              <div className={styles.card}>
                <h3>Sales Report</h3>
                <p>View store chain sales and analytics</p>
                <button className={`${styles.btn} ${styles.btnPrimary}`} onClick={handleStoreChainSalesReport}>
                  Generate Sales Report
                </button>
              </div>

              <div className={styles.card}>
                <h3>View Store Chains</h3>
                <p>List all store chains and their locations</p>
                <button className={`${styles.btn} ${styles.btnSecondary}`} onClick={handleViewStoreChains}>
                  {showStoreChainsSection ? 'Hide' : 'Show'} All Chains & Locations
                </button>
              </div>

              <div className={styles.card}>
                <h3>Remove Chain</h3>
                <p>Delete a store chain by name</p>
                <input type="text" id="chainNameToRemove" placeholder="Chain name (e.g., Walmart)" className={styles.input} />
                <button className={`${styles.btn} ${styles.btnDanger}`} onClick={removeStoreChain}>
                  Remove Chain
                </button>
              </div>

              <div className={styles.card}>
                <h3>Remove Store</h3>
                <p>Delete a store location by address</p>
                <input type="text" id="chainNameForStore" placeholder="Chain name" className={styles.input} />
                <input type="text" id="storeAddressToRemove" placeholder="Store address" className={styles.input} />
                <button className={`${styles.btn} ${styles.btnDanger}`} onClick={removeStore}>
                  Remove Store
                </button>
              </div>
            </div>

            {showStoreChainsSection && (
              <div className={styles.storeChainsSection}>
                <h2>All Store Chains & Locations</h2>
                {storeChainsData.length === 0 ? (
                  <div className={styles.emptyState}>
                    <p>No store chains in the system</p>
                  </div>
                ) : (
                  <div className={styles.chainsGrid}>
                    {storeChainsData.map((chain: any) => (
                      <div key={chain.chain_id} className={styles.chainCard}>
                        <div className={styles.chainHeader}>
                          <h3>{chain.chain_name}</h3>
                          <span className={styles.chainId}>ID: {chain.chain_id}</span>
                        </div>
                        <div className={styles.chainInfo}>
                          <p><strong>Website:</strong> {chain.chain_url || 'N/A'}</p>
                          <p><strong>Created by:</strong> {chain.created_by}</p>
                        </div>
                        
                        {chain.stores && chain.stores.length > 0 ? (
                          <div className={styles.storesSection}>
                            <h4>Locations ({chain.stores.length})</h4>
                            <div className={styles.storesList}>
                              {chain.stores.map((store: any) => (
                                <div key={store.store_id} className={styles.storeLocationCard}>
                                  <div className={styles.storeLocationInfo}>
                                    <strong>{store.store_address}</strong>
                                    <span className={styles.storeIdBadge}>Store ID: {store.store_id}</span>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        ) : (
                          <div className={styles.noStores}>
                            <p>No locations for this chain</p>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </main>

      {/* MODALS - (keeping all previous modals unchanged) */}
      {/* ... rest of modals code remains the same ... */}

      {/* Admin Dashboard Modal */}
      {showAdminDashboard && adminDashboardData && (
        <div className={styles.modalOverlay} onClick={() => setShowAdminDashboard(false)}>
          <div className={styles.modalLarge} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h2>Admin Dashboard</h2>
              <button className={styles.modalClose} onClick={() => setShowAdminDashboard(false)}>×</button>
            </div>
            <div className={styles.modalBody}>
              <div className={styles.reportSummary}>
                <div className={styles.statCard}>
                  <div className={styles.statValue}>{adminDashboardData.totalChains}</div>
                  <div className={styles.statLabel}>Total Chains</div>
                </div>
                <div className={styles.statCard}>
                  <div className={styles.statValue}>{adminDashboardData.totalStores}</div>
                  <div className={styles.statLabel}>Total Stores</div>
                </div>
              </div>
              
              <h3 style={{marginTop: '20px', marginBottom: '15px'}}>Chain Breakdown</h3>
              {adminDashboardData.chains && adminDashboardData.chains.map((chain: any) => (
                <div key={chain.chain_id} className={styles.receiptCard}>
                  <strong>{chain.chain_name}</strong>
                  <p>Chain ID: {chain.chain_id}</p>
                  <p>Website: {chain.chain_url || 'N/A'}</p>
                  <p>Created by: {chain.created_by}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Sales Report Modal */}
{showSalesReportModal && salesReportData && (
  <div className={styles.modalOverlay} onClick={() => setShowSalesReportModal(false)}>
    <div className={styles.modalLarge} onClick={(e) => e.stopPropagation()}>
      <div className={styles.modalHeader}>
        <h2>📈 Store Chain Sales Report</h2>
        <button className={styles.modalClose} onClick={() => setShowSalesReportModal(false)}>×</button>
      </div>
      <div className={styles.modalBody}>
        {salesReportData.summary && (
          <div className={styles.reportSummary}>
            <div className={styles.statCard}>
              <div className={styles.statValue}>{salesReportData.summary.totalChains}</div>
              <div className={styles.statLabel}>Total Chains</div>
            </div>
            <div className={styles.statCard}>
              <div className={styles.statValue}>${salesReportData.summary.totalSales?.toFixed(2) || '0.00'}</div>
              <div className={styles.statLabel}>Total Sales</div>
            </div>
          </div>
        )}
        
        <h3 style={{marginTop: '20px', marginBottom: '15px'}}>Chain Breakdown</h3>
        {salesReportData.storeChains && salesReportData.storeChains.map((chain: any) => (
          <div key={chain.chainId} className={styles.receiptCard}>
            <div className={styles.receiptHeader}>
              <h4>{chain.chainName}</h4>
              <span className={styles.priceHighlight}>${chain.totalSales?.toFixed(2) || '0.00'}</span>
            </div>
            <p><strong>Chain ID:</strong> {chain.chainId}</p>
            <p><strong>Website:</strong> {chain.chainUrl || 'N/A'}</p>
            <p><strong>Number of Stores:</strong> {chain.stores?.length || 0}</p>
            
            {chain.stores && chain.stores.length > 0 && (
              <div style={{marginTop: '15px'}}>
                <strong>Store Sales Breakdown:</strong>
                <div style={{marginTop: '10px'}}>
                  {chain.stores.map((store: any) => (
                    <div key={store.storeId} className={styles.storeLocationCard} style={{marginBottom: '8px'}}>
                      <div className={styles.storeLocationInfo}>
                        <strong>{store.storeAddress}</strong>
                        <span className={styles.storeIdBadge}>Sales: ${store.totalSales?.toFixed(2) || '0.00'}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  </div>
)}

      {/* Receipt History Modal */}
{showReceiptHistory && receiptHistoryData && (
  <div className={styles.modalOverlay} onClick={() => setShowReceiptHistory(false)}>
    <div className={styles.modalLarge} onClick={(e) => e.stopPropagation()}>
      <div className={styles.modalHeader}>
        <h2>Receipt History</h2>
        <button className={styles.modalClose} onClick={() => setShowReceiptHistory(false)}>×</button>
      </div>
      <div className={styles.modalBody}>
        {receiptHistoryData.receipts && receiptHistoryData.receipts.length > 0 ? (
          receiptHistoryData.receipts.map((receipt: any, index: number) => (
            <div key={index} className={styles.receiptCard}>
              <div className={styles.receiptHeader}>
                <h3>Receipt #{receipt.receipt_id}</h3>
                <span className={styles.receiptDate}>{receipt.receipt_date}</span>
              </div>
              <div className={styles.receiptDetails}>
                <p><strong>Store ID:</strong> {receipt.store_id}</p>
                <p><strong>Total:</strong> ${receipt.total_amount != null ? parseFloat(receipt.total_amount).toFixed(2) : '0.00'}</p>
                {receipt.items && receipt.items.length > 0 && (
                  <div className={styles.receiptItems}>
                    <strong>Items ({receipt.items.length}):</strong>
                    {receipt.items.map((item: any, idx: number) => (
                      <div key={idx} className={styles.receiptItem}>
                        {item.item_name} - ${item.item_price != null ? parseFloat(item.item_price).toFixed(2) : '0.00'} × {item.item_quantity}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))
        ) : (
          <p className={styles.emptyState}>No receipts found</p>
        )}
      </div>
    </div>
  </div>
)}

      {/* Report Modal */}
{showReportModal && reportData && (
  <div className={styles.modalOverlay} onClick={() => setShowReportModal(false)}>
    <div className={styles.modalMedium} onClick={(e) => e.stopPropagation()}>
      <div className={styles.modalHeader}>
        <h2>{reportData.period.toUpperCase()} Report</h2>
        <button className={styles.modalClose} onClick={() => setShowReportModal(false)}>×</button>
      </div>
      <div className={styles.modalBody}>
        {reportData.data.summary && (() => {
          // Calculate total from items if backend total is 0 or missing
          let calculatedTotal = parseFloat(reportData.data.summary.totalSpent || 0);
          if (calculatedTotal === 0 && reportData.data.receipts) {
            calculatedTotal = reportData.data.receipts.reduce((sum: number, receipt: any) => {
              if (receipt.items && Array.isArray(receipt.items)) {
                const receiptTotal = receipt.items.reduce((receiptSum: number, item: any) => {
                  const itemPrice = parseFloat(item.item_price || 0);
                  const itemQuantity = parseFloat(item.item_quantity || 0);
                  return receiptSum + (itemPrice * itemQuantity);
                }, 0);
                return sum + receiptTotal;
              }
              return sum;
            }, 0);
          }
          
          return (
            <div className={styles.reportSummary}>
              <div className={styles.statCard}>
                <div className={styles.statValue}>{reportData.data.summary.totalReceipts}</div>
                <div className={styles.statLabel}>Total Receipts</div>
              </div>
              <div className={styles.statCard}>
                <div className={styles.statValue}>${calculatedTotal.toFixed(2)}</div>
                <div className={styles.statLabel}>Total Spent</div>
              </div>
              <div className={styles.statCard}>
                <div className={styles.statValue}>{reportData.data.summary.totalItems}</div>
                <div className={styles.statLabel}>Total Items</div>
              </div>
            </div>
          );
        })()}
        <details className={styles.jsonDetails}>
          <summary>View Full Data</summary>
          <pre className={styles.jsonDisplay}>{JSON.stringify(reportData.data, null, 2)}</pre>
        </details>
      </div>
    </div>
  </div>
)}

      {/* Options Modal */}
      {showOptionsModal && optionsData && (
        <div className={styles.modalOverlay} onClick={() => setShowOptionsModal(false)}>
          <div className={styles.modalMedium} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h2>🛒 Shopping Options</h2>
              <button className={styles.modalClose} onClick={() => setShowOptionsModal(false)}>×</button>
            </div>
            <div className={styles.modalBody}>
              {optionsData.options?.summary?.best_store && (
                <div className={styles.recommendationCard}>
                  <h3>Recommended Store</h3>
                  <p><strong>{optionsData.options.summary.best_store.store_address}</strong></p>
                  <p>Chain: {optionsData.options.summary.best_store.chain_name || 'Independent'}</p>
                  <p>Items Available: {optionsData.options.summary.best_store.items_found}/{optionsData.totalItems}</p>
                  <p className={styles.priceHighlight}>Estimated Cost: ${optionsData.options.summary.best_store.total_estimated_cost.toFixed(2)}</p>
                </div>
              )}
              
              {optionsData.options?.summary?.best_chain && (
                <div className={styles.recommendationCard}>
                  <h3>Recommended Chain</h3>
                  <p><strong>{optionsData.options.summary.best_chain.chain_name}</strong></p>
                  <p>Items Available: {optionsData.options.summary.best_chain.items_found}/{optionsData.totalItems}</p>
                  <p className={styles.priceHighlight}>Estimated Cost: ${optionsData.options.summary.best_chain.total_estimated_cost.toFixed(2)}</p>
                  <p>{optionsData.options.summary.best_chain.store_count} location(s) available</p>
                </div>
              )}
              
              <details className={styles.jsonDetails}>
                <summary>View Full Analysis</summary>
                <pre className={styles.jsonDisplay}>{JSON.stringify(optionsData, null, 2)}</pre>
              </details>
            </div>
          </div>
        </div>
      )}

      {/* List Modal */}
      {showListModal && (
        <div className={styles.modalOverlay} onClick={() => setShowListModal(false)}>
          <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h2>{currentListName}</h2>
              <button className={styles.modalClose} onClick={() => setShowListModal(false)}>×</button>
            </div>
            
            <div className={styles.modalBody}>
              {listItems.length > 0 && (
                <div className={styles.itemsSection}>
                  <h3>Items ({listItems.length})</h3>
                  {listItems.map((item: any, index: number) => (
                    <div key={index} className={styles.itemCard}>
                      <div className={styles.itemInfo}>
                        <strong>{item.item_name}</strong>
                        <span>Qty: {item.estimated_quantity}</span>
                      </div>
                      <button 
                        className={`${styles.itemBtn} ${styles.itemBtnRemove}`}
                        onClick={() => removeListItemDirect(item.item_name)}
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className={styles.addItemSection}>
                <h3>Add Item</h3>
                <input type="text" id="modalListItemName" placeholder="Item name" className={styles.input} />
                <input type="number" id="modalListItemQuantity" placeholder="Quantity" min="1" defaultValue="1" className={styles.input} />
                <button className={`${styles.btn} ${styles.btnPrimary}`} onClick={addItemToListModal}>
                  Add to List
                </button>
              </div>
            </div>

            <div className={styles.modalFooter}>
              <button className={`${styles.btn} ${styles.btnSuccess}`} onClick={getListOptionsModal}>
                Find Best Stores
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Receipt Modal */}
      {showReceiptModal && (
        <div className={styles.modalOverlay} onClick={() => setShowReceiptModal(false)}>
          <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h2>Receipt #{currentReceiptId}</h2>
              <button className={styles.modalClose} onClick={() => setShowReceiptModal(false)}>×</button>
            </div>
            
            <div className={styles.modalBody}>
              <div className={styles.aiSection}>
                <h3>AI Receipt Scan</h3>
                <input
                  type="file"
                  accept="image/*"
                  ref={receiptImageInput}
                  style={{ display: 'none' }}
                  onChange={handleReceiptImageChange}
                />
                <div className={styles.aiButtons}>
                  <button className={`${styles.btn} ${styles.btnSecondary}`} onClick={onReceiptImageButtonClick}>
                    {selectedReceiptImage ? selectedReceiptImage.name : 'Select Image'}
                  </button>
                  {selectedReceiptImage && (
                    <button 
                      className={`${styles.btn} ${styles.btnPrimary}`} 
                      onClick={analyzeReceiptModal}
                      disabled={isAnalyzingReceipt}
                    >
                      {isAnalyzingReceipt ? 'Analyzing...' : 'Analyze'}
                    </button>
                  )}
                </div>
              </div>

              {receiptItems.length > 0 && (
                <div className={styles.itemsSection}>
                  <h3>Items ({receiptItems.length})</h3>
                  {receiptItems.map((item: any, index: number) => (
                    <div key={index} className={styles.itemCard}>
                      <div className={styles.itemInfo}>
                        <strong>{item.item_name}</strong>
                        <span>${item.item_price} × {item.item_quantity} = ${(item.item_price * item.item_quantity).toFixed(2)}</span>
                      </div>
                      <div className={styles.itemActions}>
                        <button 
                          className={`${styles.itemBtn} ${styles.itemBtnEdit}`}
                          onClick={() => editReceiptItemDirect(item.item_name, item.item_price, item.item_quantity)}
                        >
                          Edit
                        </button>
                        <button 
                          className={`${styles.itemBtn} ${styles.itemBtnRemove}`}
                          onClick={() => removeReceiptItemDirect(item.item_name)}
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className={styles.addItemSection}>
                <h3>Add Item Manually</h3>
                <input type="text" id="modalReceiptItemName" placeholder="Item name" className={styles.input} />
                <input type="number" id="modalReceiptItemPrice" placeholder="Price" step="0.01" className={styles.input} />
                <input type="number" id="modalReceiptItemQuantity" placeholder="Quantity" min="1" defaultValue="1" className={styles.input} />
                <button className={`${styles.btn} ${styles.btnPrimary}`} onClick={addItemToReceiptModal}>
                  Add Item
                </button>
              </div>

              <div className={styles.editItemSection}>
                <h3>Edit Item</h3>
                <input type="text" id="modalOldItemName" placeholder="Current name" className={styles.input} />
                <input type="text" id="modalNewItemName" placeholder="New name" className={styles.input} />
                <input type="number" id="modalNewItemPrice" placeholder="New price" step="0.01" className={styles.input} />
                <input type="number" id="modalNewItemQuantity" placeholder="New quantity" min="1" className={styles.input} />
                <button className={`${styles.btn} ${styles.btnPrimary}`} onClick={editItemInReceiptModal}>
                  Update Item
                </button>
              </div>
            </div>

            <div className={styles.modalFooter}>
              <button className={`${styles.btn} ${styles.btnSuccess}`} onClick={submitReceiptModal}>
                Submit Receipt
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}