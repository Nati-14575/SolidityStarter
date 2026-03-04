import React, { useEffect, useState } from "react";

import { ethers } from "ethers";

import { contractABI, contractAddress } from "../utils/constants";

export const TransactionContext = React.createContext({
  connectWallet: () => {},
  currentAccount: "",
  handleChange: (
    e: React.ChangeEvent<HTMLInputElement, HTMLInputElement>,
    name: string,
  ) => {},
  formData: {
    addressTo: "",
    amount: "",
    keyword: "",
    message: "",
  },

  sendTransaction: () => {},
  isLoading: false,
  transactions: [],
});

const { ethereum } = window as any;

const getEthereumContract = async () => {
  const provider = new ethers.BrowserProvider(ethereum);
  const signer = await provider.getSigner();

  const transactionContract = new ethers.Contract(
    contractAddress,
    contractABI,
    signer,
  );

  return transactionContract;
};

export const TransactionProvider = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  const [currentAccount, setCurrentAccount] = useState("");
  const [formData, setFormData] = useState({
    addressTo: "",
    amount: "",
    keyword: "",
    message: "",
  });

  const [isLoading, setIsLoading] = useState(false);
  const [transactionCount, setTransactionCount] = useState(
    localStorage.getItem("transactionCount") || 0,
  );
  const [transactions, setTransactions] = useState([]);
  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement>,
    name: string,
  ) => {
    setFormData((prevState) => ({ ...prevState, [name]: e.target.value }));
  };

  const getAllTransactions = async () => {
    try {
      if (!ethereum) return alert("Please install MetaMask.");
      const transactionContract = await getEthereumContract();

      const availableTransactions =
        await transactionContract.getAllTransactions();

      const structuredTransactions = availableTransactions.map(
        (transaction: any) => {
          return {
            addressTo: transaction.receiver,
            addressFrom: transaction.sender,
            timestamp: new Date(
              Number(transaction.timestamp) * 1000,
            ).toLocaleString(),
            message: transaction.message,
            keyword: transaction.keyword,
            amount: Number(ethers.formatEther(transaction.amount)),
          };
        },
      );

      setTransactions(structuredTransactions);
    } catch (error) {
      console.log(error);
      throw new Error("No ethereum object");
    }
  };
  const checkIfWalletIsConnected = async () => {
    if (!ethereum) return alert("Please install MetaMask.");
    const accounts = await ethereum.request({ method: "eth_accounts" });
    if (accounts.length) {
      const account = accounts[0];
      setCurrentAccount(account);
      getAllTransactions();
    } else {
      throw new Error("No ethereum object");
    }
  };

  const checkIfTransactionsExist = async () => {
    try {
      const transactionContract = await getEthereumContract();
      const transactionCount = await transactionContract.getTransactionCount();
      window.localStorage.setItem("transactionCount", transactionCount);
    } catch (error) {
      console.log(error);
      throw new Error("No ethereum object");
    }
  };

  const connectWallet = async () => {
    try {
      if (!ethereum) return alert("Please install MetaMask.");
      const accounts = await ethereum.request({
        method: "eth_requestAccounts",
      });

      setCurrentAccount(accounts[0]);
    } catch (error) {
      console.log(error);
      throw new Error("No ethereum object");
    }
  };

  const sendTransaction = async () => {
    try {
      if (!ethereum) return alert("Please install MetaMask.");
      const { addressTo, amount, keyword, message } = formData;
      setIsLoading(true);
      const transactionContract = await getEthereumContract();
      const parsedAmount = ethers.parseEther(amount);
      await ethereum.request({
        method: "eth_sendTransaction",
        params: [
          {
            from: currentAccount,
            to: addressTo,
            gas: "0x5208", // 21000 GWEI
            value: ethers.toBeHex(parsedAmount),
          },
        ],
      });

      const transactionHash = await transactionContract.addToBlockChain(
        addressTo,
        parsedAmount,
        message,
        keyword,
      );

      await transactionHash.wait();
      setIsLoading(false);
      const transactionsCount = await transactionContract.getTransactionCount();

      setTransactionCount(Number(transactionsCount));
      getAllTransactions();
    } catch (error) {
      console.log(error);
      throw new Error("No ethereum object");
    }
  };
  useEffect(() => {
    checkIfWalletIsConnected();
    checkIfTransactionsExist();
  }, []);

  return (
    <TransactionContext.Provider
      value={{
        connectWallet,
        currentAccount,
        handleChange,
        formData,
        sendTransaction,
        isLoading,
        transactions,
      }}
    >
      {children}
    </TransactionContext.Provider>
  );
};
