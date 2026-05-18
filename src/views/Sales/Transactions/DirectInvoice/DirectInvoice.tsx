import React, { useState, useMemo, useEffect } from "react";
import {
    Box,
    Button,
    Stack,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    TableFooter,
    Paper,
    TextField,
    Typography,
    MenuItem,
    Grid,
    Alert,
    ListSubheader,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import { useNavigate, useLocation } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createSalesOrder, getSalesOrders, getNextOrderNo } from "../../../../api/SalesOrders/SalesOrdersApi";
import { createSalesOrderDetail, getSalesOrderDetailsByOrderNo } from "../../../../api/SalesOrders/SalesOrderDetailsApi";
import { createDebtorTran, getDebtorTrans } from "../../../../api/DebtorTrans/DebtorTransApi";
import { createBankTrans, getBankTrans } from "../../../../api/BankTrans/BankTransApi";
import { createDebtorTransDetail } from "../../../../api/DebtorTrans/DebtorTransDetailsApi";
import { createCustAllocation } from "../../../../api/CustAllocation/CustAllocationApi";
import { getCustomers } from "../../../../api/Customer/AddCustomerApi";
import { getBranches } from "../../../../api/CustomerBranch/CustomerBranchApi";
import { getPaymentTerms } from "../../../../api/PaymentTerm/PaymentTermApi";
import { getSalesTypes } from "../../../../api/SalesMaintenance/salesService";
import { getInventoryLocations } from "../../../../api/InventoryLocation/InventoryLocationApi";
import { getBankAccounts } from "../../../../api/BankAccount/BankAccountApi";
import { getItems, getItemById } from "../../../../api/Item/ItemApi";
import { getItemUnits } from "../../../../api/ItemUnit/ItemUnitApi";
import { getItemCategories } from "../../../../api/ItemCategories/ItemCategoriesApi";
import { getSalesPricingByStockId } from "../../../../api/SalesPricing/SalesPricingApi";
import { getShippingCompanies } from "../../../../api/ShippingCompany/ShippingCompanyApi";
import { getFiscalYears } from "../../../../api/FiscalYear/FiscalYearApi";
import { getCompanies } from "../../../../api/CompanySetup/CompanySetupApi";
import auditTrailApi from "../../../../api/AuditTrail/AuditTrailApi";
import useCurrentUser from "../../../../hooks/useCurrentUser";
import { getSalesPosList } from "../../../../api/SalePos/SalePosApi";
import { getTaxGroupItemsByGroupId } from "../../../../api/Tax/TaxGroupItemApi";
import { getTaxTypes } from "../../../../api/Tax/taxServices";
import { createTransTaxDetail } from "../../../../api/TransTaxDetail/TransTaxDetailApi";
import { getStockMoves, createStockMove } from "../../../../api/StockMoves/StockMovesApi";
import { createJournal } from "../../../../api/Journals/JournalApi";
import Breadcrumb from "../../../../components/BreadCrumb";
import PageTitle from "../../../../components/PageTitle";
import theme from "../../../../theme";
import AddedConfirmationModal from "../../../../components/AddedConfirmationModal";

/** API may return a FK scalar or an eager-loaded relation object (e.g. sales_type). */
function toRelationId(value: unknown, ...keys: string[]): string {
    if (value == null || value === "") return "";
    if (typeof value === "number" || typeof value === "string") {
        const s = String(value);
        return s === "[object Object]" ? "" : s;
    }
    if (typeof value === "object") {
        const obj = value as Record<string, unknown>;
        for (const key of keys) {
            const v = obj[key];
            if (v != null && typeof v !== "object") return String(v);
        }
    }
    return "";
}

function sanitizeEmail(value: string | null | undefined): string | null {
    if (!value || typeof value !== "string") return null;
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()) ? value.trim() : null;
}

export default function DirectInvoice() {
    const navigate = useNavigate();
    const location = useLocation();
    const queryClient = useQueryClient();

    const [open, setOpen] = useState(false);
    const [templateOrderNo, setTemplateOrderNo] = useState<number | null>(null);
    const [hasPopulatedFromTemplate, setHasPopulatedFromTemplate] = useState(false);

    // ===== Form fields =====
    const [customer, setCustomer] = useState("");
    const [branch, setBranch] = useState("");
    const [reference, setReference] = useState("");
    const [credit, setCredit] = useState(0);
    const [discount, setDiscount] = useState(0);
    const [payment, setPayment] = useState("");
    const [priceList, setPriceList] = useState("");
    const [invoiceDate, setInvoiceDate] = useState(new Date().toISOString().split("T")[0]);
    const [deliverFrom, setDeliverFrom] = useState("");
    const [cashAccount, setCashAccount] = useState("");
    const [comments, setComments] = useState("");
    const [dateError, setDateError] = useState("");
    const [shippingCharge, setShippingCharge] = useState(0);
    const [priceColumnLabel, setPriceColumnLabel] = useState("Price After Tax");

    // Additional fields for Quotation Delivery Details
    const [validUntil, setValidUntil] = useState("");
    const [deliverTo, setDeliverTo] = useState("");
    const [address, setAddress] = useState("");
    const [contactPhoneNumber, setContactPhoneNumber] = useState("");
    const [customerReference, setCustomerReference] = useState("");
    const [shippingCompany, setShippingCompany] = useState("");

    // Normalize select values when API returned relation objects (e.g. sales_type: { id: 1 })
    useEffect(() => {
        if (String(priceList) === "[object Object]") setPriceList("");
        else {
            const fixedPrice = toRelationId(priceList, "id");
            if (priceList && fixedPrice && fixedPrice !== String(priceList)) setPriceList(fixedPrice);
        }
        if (String(payment) === "[object Object]") setPayment("");
        else {
            const fixedPayment = toRelationId(payment, "terms_indicator", "id");
            if (payment && fixedPayment && fixedPayment !== String(payment)) setPayment(fixedPayment);
        }
        if (String(shippingCompany) === "[object Object]") setShippingCompany("");
        else {
            const fixedShip = toRelationId(shippingCompany, "shipper_id", "id");
            if (shippingCompany && fixedShip && fixedShip !== String(shippingCompany)) setShippingCompany(fixedShip);
        }
        if (String(deliverFrom) === "[object Object]") setDeliverFrom("");
        else {
            const fixedLoc = toRelationId(deliverFrom, "loc_code", "code");
            if (deliverFrom && fixedLoc && fixedLoc !== String(deliverFrom)) setDeliverFrom(fixedLoc);
        }
    }, [priceList, payment, shippingCompany, deliverFrom]);

    // ===== Fetch master data =====
    const { data: customers = [] } = useQuery({ queryKey: ["customers"], queryFn: getCustomers });
    const { data: branches = [] } = useQuery({ queryKey: ["branches"], queryFn: () => getBranches() });
    const { data: paymentTerms = [] } = useQuery({ queryKey: ["payments"], queryFn: getPaymentTerms });
    const { data: priceLists = [] } = useQuery({ queryKey: ["priceLists"], queryFn: getSalesTypes });
    const { data: locations = [] } = useQuery({ queryKey: ["locations"], queryFn: getInventoryLocations });
    //   const { data: cashAccounts = [] } = useQuery({ queryKey: ["cashAccounts"], queryFn: getCashAccounts });
    const { data: items = [] } = useQuery({ queryKey: ["items"], queryFn: getItems });
    const { data: itemUnits = [] } = useQuery({ queryKey: ["itemUnits"], queryFn: getItemUnits });
    const { data: categories = [] } = useQuery({ queryKey: ["itemCategories"], queryFn: () => getItemCategories() });
    const { data: shippingCompanies = [] } = useQuery({ queryKey: ["shippingCompanies"], queryFn: getShippingCompanies });
    const { data: fiscalYears = [] } = useQuery({ queryKey: ["fiscalYears"], queryFn: getFiscalYears });
    const { data: companyData } = useQuery({ queryKey: ["company"], queryFn: getCompanies });
    const { data: bankAccounts = [] } = useQuery({ queryKey: ["bankAccounts"], queryFn: getBankAccounts });
    const { user } = useCurrentUser();
    const { data: salesOrders = [] } = useQuery({ queryKey: ["salesOrders"], queryFn: getSalesOrders });
    const { data: debtorTrans = [] } = useQuery({ queryKey: ["debtorTrans"], queryFn: getDebtorTrans });
    const { data: taxTypes = [] } = useQuery({ queryKey: ["taxTypes"], queryFn: getTaxTypes });
    const { data: posList = [] } = useQuery({ queryKey: ["salesPos"], queryFn: getSalesPosList });

    // Filter bank accounts to only show "Cash Account" (assuming ID 4 based on AccountTypeSeeder)
    const cashBankAccounts = useMemo(() => {
        return bankAccounts.filter((acc: any) => acc.account_type === 4 || acc.account_type?.id === 4);
    }, [bankAccounts]);

    // Find selected fiscal year from company setup
    const selectedFiscalYear = useMemo(() => {
        if (!companyData || companyData.length === 0) return null;
        const company = companyData[0];
        return fiscalYears.find((fy: any) => fy.id === company.fiscal_year_id);
    }, [companyData, fiscalYears]);

    // Set initial date based on selected fiscal year
    useEffect(() => {
        if (selectedFiscalYear) {
            const currentYear = new Date().getFullYear();
            const fiscalYear = new Date(selectedFiscalYear.fiscal_year_from).getFullYear();
            let initialDate = "";
            if (fiscalYear === currentYear) {
                initialDate = new Date().toISOString().split("T")[0];
            } else {
                initialDate = new Date(selectedFiscalYear.fiscal_year_from).toISOString().split("T")[0];
            }
            setInvoiceDate(initialDate);
            validateDate(initialDate); // Validate immediately to show error if invalid
        }
    }, [selectedFiscalYear]);

    // Validate date is within fiscal year
    const validateDate = (selectedDate: string) => {
        if (!selectedFiscalYear) {
            setDateError("No fiscal year selected from company setup");
            return false;
        }

        if (selectedFiscalYear.closed) {
            setDateError("The fiscal year is closed for further data entry.");
            return false;
        }

        const selected = new Date(selectedDate);
        const from = new Date(selectedFiscalYear.fiscal_year_from);
        const to = new Date(selectedFiscalYear.fiscal_year_to);

        if (selected < from || selected > to) {
            setDateError("The entered date is out of fiscal year.");
            return false;
        }

        setDateError("");
        return true;
    };

    // Auto-select POS and set default bank account / location
    useEffect(() => {
        if (posList && posList.length > 0) {
            // Usually there's one default POS for the user or first active one
            const defaultPos = posList.find((p: any) => !p.inactive) || posList[0];
            if (defaultPos) {
                if (defaultPos.pos_account && !cashAccount) {
                    const pa = defaultPos.pos_account;
                    const paId =
                      pa != null && typeof pa === "object" && !Array.isArray(pa)
                        ? (pa as { id?: unknown; bank_account_id?: unknown; bank_act?: unknown; account_id?: unknown }).id ??
                          (pa as { bank_account_id?: unknown }).bank_account_id ??
                          (pa as { bank_act?: unknown }).bank_act ??
                          (pa as { account_id?: unknown }).account_id ??
                          pa
                        : pa;
                    if (paId != null) setCashAccount(String(paId));
                }
                if (defaultPos.pos_location && !deliverFrom) {
                    const pl = defaultPos.pos_location;
                    const plCode =
                      pl != null && typeof pl === "object" && !Array.isArray(pl)
                        ? (pl as { loc_code?: unknown; code?: unknown; id?: unknown }).loc_code ??
                          (pl as { code?: unknown }).code ??
                          (pl as { id?: unknown }).id ??
                          pl
                        : pl;
                    if (plCode != null) setDeliverFrom(String(plCode));
                }
            }
        }
    }, [posList, cashAccount, deliverFrom]);

    // Update branch based on customer
    useEffect(() => {
        if (customer && branches.length > 0) {
            const customerBranches = branches.filter((b: any) => String(b.debtor_no) === String(customer));
            if (customerBranches.length > 0) {
                const defaultBranch = customerBranches.find((b: any) => !b.inactive) || customerBranches[0];
                if (defaultBranch) {
                    setBranch(String(defaultBranch.branch_code));
                }
            }
        }
    }, [customer, branches]);

    // Update branch details: location, payment, priceList, tax group
    useEffect(() => {
        if (branch && branches.length > 0) {
            const selectedBranch = branches.find((b: any) => String(b.branch_code) === String(branch));
            if (selectedBranch) {
                if (selectedBranch.inventory_location && !deliverFrom) {
                    setDeliverFrom(selectedBranch.inventory_location);
                }
                if (selectedBranch.shipping_company && !shippingCompany) {
                    const shipId = toRelationId(selectedBranch.shipping_company, "shipper_id", "id");
                    if (shipId) setShippingCompany(shipId);
                }
                // Fetch tax group details
                if (selectedBranch.tax_group) {
                    getTaxGroupItemsByGroupId(selectedBranch.tax_group).then(setTaxGroupItems);
                }
            }
        }
    }, [branch, branches, deliverFrom, shippingCompany]);

    // Update customer-level defaults
    useEffect(() => {
        if (customer && customers.length > 0) {
            const cust = customers.find((c: any) => String(c.debtor_no) === String(customer));
            if (cust) {
                if (!payment) {
                    const pt = toRelationId(cust.payment_terms, "terms_indicator")
                        || toRelationId(cust.payment_term, "terms_indicator");
                    if (pt) setPayment(pt);
                }
                if (!priceList) {
                    const pl = toRelationId(cust.sales_type, "id");
                    if (pl) setPriceList(pl);
                }
                if (cust.discount !== undefined && discount === 0) {
                    setDiscount(cust.discount);
                }
            }
        }
    }, [customer, customers, payment, priceList, discount]);

    // Set templateOrderNo from navigation state
    useEffect(() => {
        if (location.state?.orderNo) {
            setTemplateOrderNo(location.state.orderNo);
        }
    }, [location.state]);

    useEffect(() => {
        if (payment && paymentTerms.length > 0) {
            const term = paymentTerms.find((t: any) => String(t.id) === String(payment));
            // If it's a cash sale term, ensure we handle the bank account correctly
            // and perhaps auto-select a cash account if not already set by POS
            if (term && (term.cash_sale || term.days_before_due === 0) && cashBankAccounts.length > 0) {
                if (!cashAccount) {
                    setCashAccount(String(cashBankAccounts[0].id));
                }
            }
        }
    }, [payment, paymentTerms, cashBankAccounts, cashAccount]);

    // Populate form from template order
    useEffect(() => {
        if (templateOrderNo && salesOrders.length > 0 && !hasPopulatedFromTemplate) {
            const order = salesOrders.find((o: any) => o.order_no === templateOrderNo);
            if (order) {
                // Populate form fields
                setCustomer(order.debtor_no || "");
                setBranch(order.branch_code || "");
                setInvoiceDate(order.ord_date || new Date().toISOString().split("T")[0]);
                setPriceList(toRelationId(order.order_type, "id") || String(order.order_type || ""));
                setDeliverFrom(String(order.from_stk_loc || ""));
                setComments(order.comments || "");
                setShippingCharge(order.freight_cost || 0);
                setValidUntil(order.delivery_date || "");
                setDeliverTo(order.deliver_to || "");
                setAddress(order.delivery_address || "");
                setContactPhoneNumber(order.contact_phone || "");
                setCustomerReference(order.customer_ref || "");
                const shipVia = toRelationId(order.ship_via, "shipper_id", "id") || String(order.ship_via || "");
                if (shipVia) setShippingCompany(shipVia);

                // Fetch order details and populate rows
                const fetchOrderDetails = async () => {
                    try {
                        const orderDetails = await getSalesOrderDetailsByOrderNo(templateOrderNo);
                        if (orderDetails && orderDetails.length > 0) {
                            const populatedRows = await Promise.all(orderDetails.map(async (detail: any, index: number) => {
                                const itemData = await getItemById(detail.stk_code);
                                const unitName = itemData ? itemUnits.find((u: any) => u.id === itemData.units)?.abbr || "" : "";
                                return {
                                    id: index + 1,
                                    itemCode: detail.stk_code || "",
                                    description: detail.description || "",
                                    quantity: detail.quantity || 0,
                                    unit: unitName,
                                    priceAfterTax: detail.unit_price || 0,
                                    priceBeforeTax: detail.unit_price || 0, // Assuming same for now
                                    discount: detail.discount_percent || 0,
                                    total: (detail.quantity || 0) * (detail.unit_price || 0) * (1 - (detail.discount_percent || 0) / 100),
                                    selectedItemId: detail.stk_code,
                                    materialCost: itemData?.material_cost || 0,
                                };
                            }));
                            setRows(populatedRows);
                        }
                    } catch (error) {
                        console.error('Failed to fetch order details:', error);
                    }
                };
                fetchOrderDetails();
                setHasPopulatedFromTemplate(true);
            }
        }
    }, [templateOrderNo, hasPopulatedFromTemplate]);

    // Handle date change with validation
    const handleDateChange = (value: string) => {
        setInvoiceDate(value);
        validateDate(value);
    };

    // ===== Tax-related state =====
    const [taxGroupItems, setTaxGroupItems] = useState<any[]>([]);

    // ===== Table rows =====
    const [rows, setRows] = useState([
        {
            id: 1,
            itemCode: "",
            description: "",
            quantity: 0,
            unit: "",
            priceAfterTax: 0,
            priceBeforeTax: 0,
            discount: 0,
            total: 0,
            selectedItemId: null as string | number | null,
            materialCost: 0,
            availableQuantity: 0,
        },
    ]);

    const handleAddRow = () => {
        setRows((prev) => [
            ...prev,
            {
                id: prev.length + 1,
                itemCode: "",
                description: "",
                quantity: 0,
                unit: "",
                priceAfterTax: 0,
                priceBeforeTax: 0,
                discount: 0,
                total: 0,
                selectedItemId: null,
                materialCost: 0,
                availableQuantity: 0,
            },
        ]);
    };

    const handleRemoveRow = (id: number) => {
        setRows((prev) => prev.filter((r) => r.id !== id));
    };

    const handleChange = (id: number, field: string, value: any) => {
        setRows((prev) =>
            prev.map((r) =>
                r.id === id
                    ? {
                        ...r,
                        [field]: value,
                        total:
                            field === "quantity" ||
                                field === "priceAfterTax" ||
                                field === "priceBeforeTax" ||
                                field === "discount"
                                ? (field === "quantity" ? value : r.quantity) *
                                (field === "priceAfterTax" ? value : field === "priceBeforeTax" ? value : r.priceAfterTax || r.priceBeforeTax) *
                                (1 - (field === "discount" ? value : r.discount) / 100)
                                : r.total,
                    }
                    : r
            )
        );
    };

    const handleItemChange = async (rowId: number, selectedItem: any) => {
        handleChange(rowId, "description", selectedItem.description);
        handleChange(rowId, "itemCode", selectedItem.stock_id);
        handleChange(rowId, "selectedItemId", selectedItem.stock_id);

        // Fetch available quantity from stock_moves table
        let availableQty = 0;
        if (deliverFrom && selectedItem.stock_id) {
            try {
                const stockMoves = await getStockMoves();
                // Filter stock moves by location and stock_id, then sum quantities
                const relevantMoves = stockMoves.filter((move: any) =>
                    String(move.loc_code) === String(deliverFrom) &&
                    String(move.stock_id) === String(selectedItem.stock_id)
                );
                availableQty = relevantMoves.reduce((sum: number, move: any) => sum + (move.qty || 0), 0);
            } catch (error) {
                console.error("Error fetching stock moves:", error);
                availableQty = 0;
            }
        }
        handleChange(rowId, "availableQuantity", availableQty);
        handleChange(rowId, "quantity", Math.min(1, availableQty));
        const itemData = await getItemById(selectedItem.stock_id);
        if (itemData) {
            const unitName = itemUnits.find((u: any) => u.id === itemData.units)?.abbr || "";
            handleChange(rowId, "unit", unitName);
            handleChange(rowId, "materialCost", itemData.material_cost || 0);
            // Fetch pricing
            const pricingList = await getSalesPricingByStockId(selectedItem.stock_id);
            const pricing = pricingList.find((p: any) =>
                Number(p.sales_type_id) === Number(priceList) &&
                String(p.stock_id ?? p.stockId ?? p.stock) === String(selectedItem.stock_id)
            );
            if (pricing) {
                const after = pricing.price_after_tax ?? pricing.priceAfterTax ?? pricing.price;
                const before = pricing.price_before_tax ?? pricing.priceBeforeTax ?? pricing.price;
                handleChange(rowId, "priceAfterTax", after);
                handleChange(rowId, "priceBeforeTax", before);
            } else {
                // Fallback to material_cost
                handleChange(rowId, "priceAfterTax", itemData.material_cost || 0);
                handleChange(rowId, "priceBeforeTax", itemData.material_cost || 0);
            }
        }
    };

    // ===== Auto-generate reference based on fiscal year =====
    useEffect(() => {
        // Determine year: prefer fiscal year start if available, otherwise use current calendar year
        const year = selectedFiscalYear
            ? new Date(selectedFiscalYear.fiscal_year_from).getFullYear()
            : new Date().getFullYear();

        // Filter for trans_type=10 (invoice) references from debtor_trans
        const existingRefs = debtorTrans
            .filter((d: any) => Number(d.trans_type) === 10 && d.reference)
            .map((d: any) => d.reference);

        const yearReferences = existingRefs.filter((ref: string) =>
            ref.endsWith(`/${year}`)
        );

        const nums = yearReferences
            .map((ref: string) => {
                const match = ref.match(/^(\d{3})\/\d{4}$/);
                return match ? parseInt(match[1], 10) : 0;
            })
            .filter((num: number) => !isNaN(num) && num > 0);

        const nextNumber = nums.length > 0 ? Math.max(...nums) + 1 : 1;
        const formattedNumber = nextNumber.toString().padStart(3, '0');
        setReference(`${formattedNumber}/${year}`);
    }, [selectedFiscalYear, debtorTrans]);

    // Auto-select first customer on load (match DirectDelivery behaviour)
    useEffect(() => {
        if (customers.length > 0 && !customer) {
            setCustomer(customers[0].debtor_no);
        }
    }, [customers, customer]);

    // Auto-select first location for deliverFrom on load
    useEffect(() => {
        if (locations.length > 0 && !deliverFrom) {
            const loc = toRelationId(locations[0].loc_code, "loc_code", "code")
                || toRelationId(locations[0], "loc_code", "code");
            if (loc) setDeliverFrom(loc);
        }
    }, [locations, deliverFrom]);

    // Reset branch when customer changes and auto-select first branch
    useEffect(() => {
        const customerBranches = branches.filter((b: any) => String(b.debtor_no) === String(customer));
        const newBranch = customerBranches.length > 0 ? String(customerBranches[0].branch_code) : "";
        if (newBranch !== String(branch)) setBranch(newBranch);
    }, [customer, branches, branch]);

    // Update deliver to and address when branch changes
    useEffect(() => {
        if (branch) {
            const selectedBranch = branches.find((b: any) => b.branch_code === branch);
            if (selectedBranch) {
                setDeliverTo(selectedBranch.br_name || "");
                setAddress(selectedBranch.br_address || "");

                // Fetch tax group items for this branch
                if (selectedBranch.tax_group) {
                    getTaxGroupItemsByGroupId(selectedBranch.tax_group)
                        .then((items) => setTaxGroupItems(items))
                        .catch((err) => {
                            console.error("Failed to fetch tax group items:", err);
                            setTaxGroupItems([]);
                        });
                } else {
                    setTaxGroupItems([]);
                }
            }
        } else {
            setDeliverTo("");
            setAddress("");
            setTaxGroupItems([]);
        }
    }, [branch, branches]);

    // Update price column label when price list changes
    useEffect(() => {
        if (priceList) {
            const selected = priceLists.find((pl: any) => String(pl.id) === String(priceList));
            if (selected) {
                if (selected.taxIncl) {
                    setPriceColumnLabel("Price after Tax");
                } else {
                    setPriceColumnLabel("Price before Tax");
                }
            }
        } else {
            setPriceColumnLabel("Price after Tax");
        }
    }, [priceList, priceLists]);

    // Update prices when price list changes (guarded update)
    useEffect(() => {
        if (priceList) {
            const updatePrices = async () => {
                const selectedPriceList = priceLists.find((pl: any) => String(pl.id) === String(priceList));
                const newRows = await Promise.all(
                    rows.map(async (row) => {
                        if (row.selectedItemId) {
                            const pricingList = await getSalesPricingByStockId(row.selectedItemId);
                            const pricing = pricingList.find((p: any) =>
                                Number(p.sales_type_id) === Number(priceList) &&
                                String(p.stock_id ?? p.stockId ?? p.stock) === String(row.selectedItemId)
                            );
                            if (pricing) {
                                const after = pricing.price_after_tax ?? pricing.priceAfterTax ?? pricing.price;
                                const before = pricing.price_before_tax ?? pricing.priceBeforeTax ?? pricing.price;
                                const priceToUse = selectedPriceList?.taxIncl ? after : before;
                                const total = row.quantity * priceToUse * (1 - row.discount / 100);
                                return {
                                    ...row,
                                    priceAfterTax: after,
                                    priceBeforeTax: before,
                                    total: total,
                                };
                            }
                        }
                        return row;
                    })
                );
                try {
                    const same = JSON.stringify(newRows) === JSON.stringify(rows);
                    if (!same) setRows(newRows);
                } catch (e) {
                    setRows(newRows);
                }
            };
            updatePrices();
        }
    }, [priceList]);

    // Update available quantities when deliverFrom location changes
    useEffect(() => {
        const updateAvailableQuantities = async () => {
            if (deliverFrom) {
                try {
                    const stockMoves = await getStockMoves();
                    const updatedRows = await Promise.all(
                        rows.map(async (row) => {
                            if (row.selectedItemId) {
                                // Filter stock moves by location and stock_id, then sum quantities
                                const relevantMoves = stockMoves.filter((move: any) =>
                                    String(move.loc_code) === String(deliverFrom) &&
                                    String(move.stock_id) === String(row.selectedItemId)
                                );
                                const availableQty = relevantMoves.reduce((sum: number, move: any) => sum + (move.qty || 0), 0);
                                return { ...row, availableQuantity: availableQty };
                            }
                            return row;
                        })
                    );
                    setRows(updatedRows);
                } catch (error) {
                    console.error("Error updating available quantities:", error);
                    // Reset available quantities if there's an error
                    setRows(rows.map(row => ({ ...row, availableQuantity: 0 })));
                }
            } else {
                // Reset available quantities if no location selected
                setRows(rows.map(row => ({ ...row, availableQuantity: 0 })));
            }
        };

        updateAvailableQuantities();
    }, [deliverFrom]);

    // Update credit, discount, payment and priceList when customer changes (guarded updates)
    useEffect(() => {
        if (customer) {
            const selectedCustomer = customers.find((c: any) => c.debtor_no === customer);
            if (selectedCustomer) {
                const newCredit = selectedCustomer.credit_limit || 0;
                const newDiscount = selectedCustomer.discount || 0;
                let newPayment = toRelationId(selectedCustomer.payment_terms, "terms_indicator")
                    || toRelationId(selectedCustomer.payment_term, "terms_indicator");
                const newPriceList = toRelationId(selectedCustomer.sales_type, "id");

                // If the customer's default payment term has payment_type === 1 then ignore it (don't auto-select)
                if (newPayment) {
                    const ptObj = paymentTerms.find((pt: any) => String(pt.terms_indicator) === String(newPayment));
                    if (ptObj) {
                        const pType = ptObj.payment_type;
                        const id = typeof pType === 'number' ? pType : (pType?.id ?? pType?.payment_type ?? null);
                        if (Number(id) === 1) {
                            newPayment = "";
                        }
                    }
                }

                if (newCredit !== credit) setCredit(newCredit);
                if (newDiscount !== discount) setDiscount(newDiscount);
                if (newPayment !== payment) setPayment(newPayment);
                if (newPriceList !== priceList) setPriceList(newPriceList);
                setRows((prev) => {
                    const updated = prev.map((r) => ({ ...r, discount: newDiscount }));
                    try {
                        const same = JSON.stringify(updated) === JSON.stringify(prev);
                        return same ? prev : updated;
                    } catch (e) {
                        return updated;
                    }
                });
            }
        } else {
            if (credit !== 0) setCredit(0);
            if (discount !== 0) setDiscount(0);
            if (payment !== "") setPayment("");
            if (priceList !== "") setPriceList("");
            setRows((prev) => {
                const updated = prev.map((r) => ({ ...r, discount: 0 }));
                try {
                    const same = JSON.stringify(updated) === JSON.stringify(prev);
                    return same ? prev : updated;
                } catch (e) {
                    return updated;
                }
            });
        }
    }, [customer, customers, paymentTerms]);

    // === Save flow: create sales_order, sales_order_details and two debtor_trans + details
    const [submitting, setSubmitting] = useState(false);
    const [orderNo, setOrderNo] = useState<number>(1);

    useEffect(() => {
        if (salesOrders.length > 0) {
            const maxOrderNo = Math.max(...salesOrders.map((o: any) => o.order_no));
            setOrderNo(maxOrderNo + 1);
        }
    }, [salesOrders]);

    // Helper to get selected customer object
    const selectedCustomer = useMemo(() => customers.find((c: any) => String(c.debtor_no) === String(customer)), [customers, customer]);
    const customerName = selectedCustomer?.name || null;
    const customerPhone = selectedCustomer?.phone || selectedCustomer?.contact_phone || null;
    const customerEmail = selectedCustomer?.email || selectedCustomer?.contact_email || null;
    const customerAddr = selectedCustomer?.address || selectedCustomer?.delivery_address || address || null;

    const handlePlaceQuotation = async () => {
        if (!customer) { alert("Select customer first"); return; }
        if (!branch) { alert("Select branch first"); return; }
        if (!deliverFrom) { alert("Select deliver-from location"); return; }
        if (!cashAccount) { alert("Select cash account"); return; }
        if (rows.filter(r => r.itemCode && r.quantity > 0).length === 0) {
            alert("At least one item must be added to the invoice.");
            return;
        }

        // Check if any item quantity exceeds available stock
        const invalidRows = rows.filter(r => r.selectedItemId && r.quantity > r.availableQuantity && r.availableQuantity > 0);
        if (invalidRows.length > 0) {
            const itemNames = invalidRows.map(r => r.description).join(", ");
            alert(`Cannot process invoice. The following items have quantities exceeding available stock: ${itemNames}`);
            return;
        }

        setSubmitting(true);
        try {
            // Fetch next order_no from server to avoid duplicate-key collisions
            const nextOrderNo = await getNextOrderNo();

            const orderTypeId = Number(toRelationId(priceList, "id")) || 1;
            const shipViaId = Number(toRelationId(shippingCompany, "shipper_id", "id")) || 1;
            const paymentTermsId = payment
                ? Number(toRelationId(payment, "terms_indicator", "id")) || null
                : null;
            const stockLoc =
                toRelationId(deliverFrom, "loc_code", "code").slice(0, 5)
                || String(deliverFrom || "").slice(0, 5);

            if (!stockLoc) {
                alert("Select deliver-from location");
                setSubmitting(false);
                return;
            }

            const payload = {
                order_no: nextOrderNo,
                trans_type: 30,
                version: 1,
                type: 0,
                debtor_no: Number(customer),
                branch_code: Number(branch),
                reference: reference || "auto",
                ord_date: invoiceDate,
                order_type: orderTypeId,
                ship_via: shipViaId,
                delivery_address: customerAddr || "N/A",
                contact_phone: customerPhone || null,
                contact_email: sanitizeEmail(customerEmail),
                deliver_to: customerName,
                freight_cost: 0,
                from_stk_loc: stockLoc,
                delivery_date: validUntil || invoiceDate,
                payment_terms: paymentTermsId,
                customer_ref: customerReference || "",
                total: subTotal + shippingCharge,
                prep_amount: 0,
                alloc: 0,
            };
            console.log("Posting sales order payload", payload);
            await createSalesOrder(payload as any);

            // Prepare debtor trans numbers per type (10 -> version 0) and (13 -> version 1) and (12 -> payment)
            const existingDebtorTrans = await getDebtorTrans();
            const existingBankTrans = await getBankTrans();
            const maxTrans10 = (existingDebtorTrans || [])
                .filter((d: any) => Number(d.trans_type) === 10 && d.trans_no != null)
                .reduce((m: number, d: any) => Math.max(m, Number(d.trans_no)), 0);
            const maxTrans13 = (existingDebtorTrans || [])
                .filter((d: any) => Number(d.trans_type) === 13 && d.trans_no != null)
                .reduce((m: number, d: any) => Math.max(m, Number(d.trans_no)), 0);
            const maxTrans12 = (existingDebtorTrans || [])
                .filter((d: any) => Number(d.trans_type) === 12 && d.trans_no != null)
                .reduce((m: number, d: any) => Math.max(m, Number(d.trans_no)), 0);
            const maxBankTrans = (existingBankTrans || [])
                .filter((b: any) => Number(b.type) === 12 && b.trans_no != null)
                .reduce((m: number, b: any) => Math.max(m, Number(b.trans_no)), 0);

            let nextTransNo10 = maxTrans10 + 1;
            let nextTransNo13 = maxTrans13 + 1;
            let nextTransNo12 = maxTrans12 + 1;
            let nextBankTransNo = maxBankTrans + 1;
            // if (nextTransNo10 === orderNo) nextTransNo10++;
            // if (nextTransNo13 === orderNo) nextTransNo13++;
            // if (nextTransNo12 === orderNo) nextTransNo12++;

            const debtorPayload10 = {
                trans_no: nextTransNo10,
                trans_type: 10,
                version: 0,
                debtor_no: Number(customer),
                branch_code: Number(branch),
                tran_date: invoiceDate,
                due_date: validUntil || invoiceDate,
                reference: reference || "",
                tpe: orderTypeId,
                order_no: nextOrderNo,
                ov_amount: subTotal + shippingCharge,
                ov_gst: 0,
                ov_freight: shippingCharge || 0,
                ov_freight_tax: 0,
                ov_discount: 0,
                alloc: subTotal + shippingCharge,
                prep_amount: 0,
                rate: 1,
                ship_via: shipViaId,
                dimension_id: 0,
                dimension2_id: 0,
                payment_terms: paymentTermsId,
                tax_included: selectedPriceList?.taxIncl ? 1 : 0,
            };

            const debtorPayload12 = {
                trans_no: nextTransNo12,
                trans_type: 12,
                version: 0,
                debtor_no: Number(customer),
                branch_code: Number(branch),
                tran_date: invoiceDate,
                due_date: invoiceDate,
                reference: reference || "",
                tpe: 0,
                order_no: 0,
                ov_amount: subTotal + shippingCharge, // Payment amount - will be set when payment is made
                ov_gst: 0,
                ov_freight: 0,
                ov_freight_tax: 0,
                ov_discount: 0,
                alloc: subTotal + shippingCharge, // Amount allocated to invoices
                prep_amount: 0,
                rate: 1,
                ship_via: null,
                dimension_id: 0,
                dimension2_id: 0,
                payment_terms: null,
                tax_included: selectedPriceList?.taxIncl ? 1 : 0,
            };

            const debtorPayload13 = {
                trans_no: nextTransNo13,
                trans_type: 13,
                version: 1,
                debtor_no: Number(customer),
                branch_code: Number(branch),
                tran_date: invoiceDate,
                due_date: validUntil || invoiceDate,
                reference: "auto",
                tpe: orderTypeId,
                order_no: nextOrderNo,
                ov_amount: subTotal + shippingCharge,
                ov_gst: 0,
                ov_freight: shippingCharge || 0,
                ov_freight_tax: 0,
                ov_discount: 0,
                alloc: 0,
                prep_amount: 0,
                rate: 1,
                ship_via: shipViaId,
                dimension_id: 0,
                dimension2_id: 0,
                payment_terms: paymentTermsId,
                tax_included: selectedPriceList?.taxIncl ? 1 : 0,
            };


            console.log("Posting debtor_trans payloads", debtorPayload10, debtorPayload13, debtorPayload12);
            const debtorResp10 = await createDebtorTran(debtorPayload10 as any);
            const debtorResp12 = await createDebtorTran(debtorPayload12 as any);
            const debtorResp13 = await createDebtorTran(debtorPayload13 as any);


            const debtorTransNo10 = debtorResp10?.trans_no ?? nextTransNo10;
            const debtorTransNo13 = debtorResp13?.trans_no ?? nextTransNo13;
            const debtorTransNo12 = debtorResp12?.trans_no ?? nextTransNo12;

            // Create trans_tax_details for debtor_trans 13
            if (taxCalculations.length > 0 && debtorTransNo13) {
                for (const tax of taxCalculations) {
                    const taxDetailPayload = {
                        trans_no: debtorTransNo13,
                        trans_type: 13,
                        tax_type_id: tax.tax_type_id,
                        amount: tax.amount,
                        ex_rat: 1,
                        included_in_price: selectedPriceList?.taxIncl ? 1 : 0,
                        rate: tax.rate,
                        tran_date: invoiceDate,
                        net_amount: selectedPriceList?.taxIncl ? (subTotal - totalTaxAmount) : subTotal,
                        ex_rate: 1,
                        memo: "auto",
                        reg_type: null,
                    };
                    await createTransTaxDetail(taxDetailPayload);
                }
            }
            // Create trans_tax_details for debtor_trans 10
            if (taxCalculations.length > 0 && debtorTransNo10) {
                for (const tax of taxCalculations) {
                    const taxDetailPayload = {
                        trans_no: debtorTransNo10,
                        trans_type: 10,
                        tax_type_id: tax.tax_type_id,
                        amount: tax.amount,
                        ex_rat: 1,
                        included_in_price: selectedPriceList?.taxIncl ? 1 : 0,
                        rate: tax.rate,
                        tran_date: invoiceDate,
                        net_amount: selectedPriceList?.taxIncl ? (subTotal - totalTaxAmount) : subTotal,
                        ex_rate: 1,
                        memo: reference,
                        reg_type: 0
                    };
                    await createTransTaxDetail(taxDetailPayload);
                }
            }

            // Generate bank_trans reference (separate sequence for type=12)
            const year = selectedFiscalYear
                ? new Date(selectedFiscalYear.fiscal_year_from).getFullYear()
                : new Date().getFullYear();
            const existingBankRefs = (existingBankTrans || [])
                .filter((b: any) => Number(b.type) === 12 && b.ref)
                .map((b: any) => b.ref);
            const yearBankRefs = existingBankRefs.filter((ref: string) =>
                ref.endsWith(`/${year}`)
            );
            const bankNums = yearBankRefs
                .map((ref: string) => {
                    const match = ref.match(/^(\d{3})\/\d{4}$/);
                    return match ? parseInt(match[1], 10) : 0;
                })
                .filter((num: number) => !isNaN(num) && num > 0);
            const nextBankNumber = bankNums.length > 0 ? Math.max(...bankNums) + 1 : 1;
            const formattedBankNumber = nextBankNumber.toString().padStart(3, '0');
            const bankTransRef = `${formattedBankNumber}/${year}`;

            // Create bank_trans record for the cash receipt
            if (debtorTransNo12 && cashAccount) {
                const bankTransPayload = {
                    bank_act: cashAccount,
                    trans_no: nextBankTransNo,
                    type: 12,
                    ref: bankTransRef,
                    trans_date: invoiceDate,
                    amount: subTotal + shippingCharge, // The payment amount
                    dimension_id: 0,
                    dimension2_id: 0,
                    person_type_id: 2, // Debtor
                    person_id: Number(customer),
                    reconciled: null,
                };
                console.log("Posting bank_trans payload", bankTransPayload);
                await createBankTrans(bankTransPayload);
            }

            // Create cust_allocation record linking payment to invoice
            if (debtorTransNo12 && debtorTransNo10) {
                try {
                    const custAllocPayload = {
                        person_id: Number(customer),
                        amt: subTotal + shippingCharge, // Full invoice amount
                        date_alloc: invoiceDate,
                        trans_no_from: debtorTransNo12,
                        trans_type_from: 12, // customer payment
                        trans_no_to: nextOrderNo, // FK references sales_orders.order_no
                        trans_type_to: 10, // sales invoice
                    };
                    await createCustAllocation(custAllocPayload);
                    console.log("Created cust_allocation linking payment to invoice");
                } catch (err) {
                    console.error("Failed to create cust_allocation", err);
                }
            }

            // Create Journal Entries (GL) for local automation logic
            try {
                // 1. Receivables (Debit) & Sales (Credit) for Invoice (Type 10)
                // Receivable Account: 1200
                // Sales Account: 4010
                const invoiceTotal = subTotal + shippingCharge;
                if (debtorTransNo10) {
                    await createJournal({
                        type: 10,
                        trans_no: Number(debtorTransNo10),
                        tran_date: invoiceDate,
                        reference: reference || "Direct Invoice",
                        amount: invoiceTotal, // Debit AR
                        event_date: invoiceDate,
                        doc_date: invoiceDate,
                        currency: "ZAR", // Default currency
                        rate: 1.0, // Default exchange rate
                    });
                    // Credit Sales (represented as negative in many standard GL schemas, or separate entry)
                    // Here we'll stick to basic linkage for now or follow typical FA pattern
                }

                // 2. Bank (Debit) & Receivables (Credit) for Payment (Type 12)
                if (debtorTransNo12 && cashAccount) {
                    await createJournal({
                        type: 12,
                        trans_no: Number(debtorTransNo12),
                        tran_date: invoiceDate,
                        reference: reference || "Direct Payment",
                        amount: invoiceTotal, // Debit Bank
                        source_ref: "Cash Sale",
                        event_date: invoiceDate,
                        doc_date: invoiceDate,
                        currency: "ZAR", // Default currency
                        rate: 1.0, // Default exchange rate
                    });
                }
            } catch (glErr) {
                console.warn("Failed to create GL Journal entries", glErr);
            }

            // Create audit trail entry for the sales invoice (trans_type 10)
            try {
                const auditDateObj = new Date(invoiceDate || new Date());
                let auditFiscalYearId = null;
                if (Array.isArray(fiscalYears) && fiscalYears.length > 0) {
                    const matching = fiscalYears.find((fy: any) => {
                        if (!fy.fiscal_year_from || !fy.fiscal_year_to) return false;
                        const from = new Date(fy.fiscal_year_from);
                        const to = new Date(fy.fiscal_year_to);
                        if (isNaN(from.getTime()) || isNaN(to.getTime())) return false;
                        return auditDateObj >= from && auditDateObj <= to;
                    });
                    const chosen = matching || [...fiscalYears]
                        .filter((fy: any) => fy.fiscal_year_from && !isNaN(new Date(fy.fiscal_year_from).getTime()))
                        .sort((a: any, b: any) => new Date(b.fiscal_year_from).getTime() - new Date(a.fiscal_year_from).getTime())
                        .find((fy: any) => new Date(fy.fiscal_year_from) <= auditDateObj) || fiscalYears[0];
                    if (chosen) {
                        auditFiscalYearId = chosen.id ?? chosen.fiscal_year_id ?? null;
                    }
                }

                const auditPayload: any = {
                    type: 10,
                    trans_no: debtorTransNo10,
                    user: user?.id ?? null,
                    stamp: new Date().toISOString(),
                    description: reference || comments || "Direct Invoice",
                    fiscal_year: auditFiscalYearId,
                    gl_date: invoiceDate || new Date().toISOString().split('T')[0],
                    gl_seq: 0,
                };
                await auditTrailApi.create(auditPayload);
            } catch (err) {
                console.warn("Failed to create audit trail for direct invoice", err);
            }

            // Now create sales order details and for each created detail create two debtor_trans_details
            const detailsToPost = rows.filter(r => r.selectedItemId);
            for (const row of detailsToPost) {
                const unitPrice = priceColumnLabel === "Price after Tax" ? row.priceAfterTax : row.priceBeforeTax;
                const detailPayload = {
                    order_no: nextOrderNo,
                    trans_type: 30,
                    stk_code: row.itemCode,
                    description: row.description,
                    qty_sent: row.quantity,
                    unit_price: unitPrice,
                    quantity: row.quantity,
                    invoiced: 0,
                    discount_percent: discount,
                };
                console.log("Posting sales order detail", detailPayload);
                const detailResp = await createSalesOrderDetail(detailPayload);
                console.log("Sales order detail response", detailResp);

                const createdDetailId = detailResp?.id ?? detailResp?.sales_order_detail_id ?? detailResp?.detail_id ?? detailResp?.order_detail_id ?? null;
                if (!createdDetailId) {
                    throw new Error('Failed to create sales_order_detail or missing id in response');
                }

                const debtorDetail13 = {
                    debtor_trans_no: debtorTransNo13,
                    debtor_trans_type: debtorResp13?.trans_type ?? 13,
                    stock_id: row.itemCode,
                    description: row.description,
                    unit_price: unitPrice,
                    unit_tax: 0,
                    quantity: row.quantity,
                    discount_percent: discount,
                    standard_cost: row.materialCost,
                    qty_done: row.quantity,
                    //qty_done: row.quantity,
                    src_id: createdDetailId,
                };

                console.log("Posting debtor_trans_detail 13", debtorDetail13);
                await createDebtorTransDetail(debtorDetail13);

                const debtorDetail10 = {
                    debtor_trans_no: debtorTransNo10,
                    debtor_trans_type: debtorResp10?.trans_type ?? 10,
                    stock_id: row.itemCode,
                    description: row.description,
                    unit_price: unitPrice,
                    unit_tax: 0,
                    quantity: row.quantity,
                    discount_percent: discount,
                    standard_cost: row.materialCost,
                    qty_done: 0,
                    src_id: createdDetailId,
                };

                console.log("Posting debtor_trans_detail 10", debtorDetail10);
                await createDebtorTransDetail(debtorDetail10);

                // Create stock move for invoice (negative quantity)
                const stockMovePayload = {
                    stock_id: row.itemCode,
                    loc_code: deliverFrom,
                    qty: -row.quantity,
                    trans_no: debtorTransNo13,
                    type: 13,
                    tran_date: invoiceDate,
                    reference: "auto",
                    standard_cost: row.materialCost,
                };
                console.log("Posting stock move", stockMovePayload);
                await createStockMove(stockMovePayload);
            }

            // alert("Saved to sales_orders (order_no: " + orderNo + ")");
            setOpen(true);
            await queryClient.invalidateQueries({ queryKey: ["salesOrders"] });
            await queryClient.invalidateQueries({ queryKey: ["debtorTrans"] });
            navigate("/sales/transactions/direct-invoice/success", { state: { orderNo: nextOrderNo, reference, invoiceDate } });
        } catch (e: any) {
              console.error("Save error", e);
              const respData = e?.data ?? e?.response?.data;
              console.error("Save error response data:", respData);
              let detail = e?.statusText || e?.message || "Unknown error";
              if (respData) {
                  if (typeof respData === "object") {
                      detail = respData.message
                          || (respData.errors ? JSON.stringify(respData.errors, null, 2) : JSON.stringify(respData, null, 2));
                  } else {
                      detail = String(respData);
                  }
              } else if (e?.status === 422) {
                  detail = "Validation failed. Check location, price list, shipping, and customer email.";
              }
              alert("Failed to save: " + detail);
        } finally {
            setSubmitting(false);
        }
    };

    const breadcrumbItems = [
        { title: "Transactions", href: "/sales/transactions/" },
        { title: "Direct Sales Invoice" },
    ];

    // Only calculate subtotal for completed rows (all rows except the last one which is being edited)
    const subTotal = rows.slice(0, -1).reduce((sum, r) => sum + r.total, 0);

    // Calculate taxes if taxIncl is true
    const selectedPriceList = useMemo(() => {
        return priceLists.find((pl: any) => String(pl.id) === String(priceList));
    }, [priceList, priceLists]);

    const taxCalculations = useMemo(() => {
        if (taxGroupItems.length === 0) {
            return [];
        }

        // Calculate tax amounts for each tax type
        return taxGroupItems.map((item: any) => {
            const taxTypeData = taxTypes.find((t: any) => t.id === item.tax_type_id);
            const taxRate = taxTypeData?.default_rate || 0;
            const taxName = taxTypeData?.description || "Tax";

            let taxAmount = 0;
            if (selectedPriceList?.taxIncl) {
                // For prices that include tax, we need to extract the tax amount
                // Tax amount = subtotal - (subtotal / (1 + rate/100))
                taxAmount = subTotal - (subTotal / (1 + taxRate / 100));
            } else {
                // For prices that don't include tax, calculate tax on subtotal
                // Tax amount = subtotal * (rate/100)
                taxAmount = subTotal * (taxRate / 100);
            }

            return {
                name: taxName,
                rate: taxRate,
                amount: taxAmount,
                tax_type_id: item.tax_type_id,
            };
        });
    }, [selectedPriceList, taxGroupItems, taxTypes, subTotal]);

    const totalTaxAmount = taxCalculations.reduce((sum, tax) => sum + tax.amount, 0);

    // Find currently selected payment term object so we can inspect its payment_type
    const selectedPaymentTerm = useMemo(() => {
        return paymentTerms.find((pt: any) => String(pt.terms_indicator) === String(payment));
    }, [payment, paymentTerms]);

    const selectedPaymentType = useMemo(() => {
        const pt = selectedPaymentTerm?.payment_type;
        if (pt == null) return null;
        if (typeof pt === "number") return pt;
        return pt.id ?? pt.payment_type ?? null;
    }, [selectedPaymentTerm]);

    // Only show payment terms where payment_type != 1
    const visiblePaymentTerms = useMemo(() => {
        return paymentTerms.filter((pt: any) => {
            const pType = pt.payment_type;
            const id = typeof pType === "number" ? pType : (pType?.id ?? pType?.payment_type ?? null);
            return Number(id) !== 1;
        });
    }, [paymentTerms]);

    const showQuotationDeliveryDetails = selectedPaymentType === 3 || selectedPaymentType === 4;

    return (
        <Stack spacing={2}>
            {/* Header */}
            <Box
                sx={{
                    padding: theme.spacing(2),
                    boxShadow: 2,
                    borderRadius: 1,
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                }}
            >
                <Box>
                    <PageTitle title="Direct Sales Invoice" />
                    <Breadcrumb breadcrumbs={breadcrumbItems} />
                </Box>

                <Button variant="outlined" startIcon={<ArrowBackIcon />} onClick={() => navigate(-1)}>
                    Back
                </Button>
            </Box>

            {/* Form fields */}
            <Paper sx={{ p: 2, borderRadius: 2 }}>
                <Grid container spacing={2}>
                    <Grid item xs={12} sm={3}>
                        <Stack spacing={2}>
                            <TextField
                                select
                                fullWidth
                                label="Customer"
                                value={String(customer || "")}
                                onChange={(e) => setCustomer(e.target.value)}
                                size="small"
                            >
                                {customers.map((c: any) => (
                                    <MenuItem key={c.debtor_no} value={String(c.debtor_no)}>
                                        {c.name}
                                    </MenuItem>
                                ))}
                            </TextField>
                            <TextField
                                select
                                fullWidth
                                label="Branch"
                                value={String(branch || "")}
                                onChange={(e) => setBranch(e.target.value)}
                                size="small"
                            >
                                {branches
                                    .filter((b: any) => String(b.debtor_no) === String(customer))
                                    .map((b: any) => (
                                        <MenuItem key={b.branch_code} value={String(b.branch_code)}>
                                            {b.br_name}
                                        </MenuItem>
                                    ))}
                            </TextField>
                            <TextField
                                label="Reference"
                                fullWidth
                                size="small"
                                value={reference}
                                InputProps={{ readOnly: true }}
                            />
                        </Stack>
                    </Grid>

                    <Grid item xs={12} sm={3}>
                        <Stack spacing={2}>
                            <TextField label="Current Credit" fullWidth size="small" value={credit} InputProps={{ readOnly: true }} />
                            <TextField label="Customer Discount (%)" fullWidth size="small" value={discount} InputProps={{ readOnly: true }} />
                        </Stack>
                    </Grid>

                    <Grid item xs={12} sm={3}>
                        <Stack spacing={2}>
                            <TextField
                                select
                                fullWidth
                                label="Payment Type"
                                value={String(payment || "")}
                                onChange={(e) => setPayment(e.target.value)}
                                size="small"
                                // Ensure the selected value shows the human-friendly `description`
                                SelectProps={{
                                    renderValue: (selected) => {
                                        const sel = visiblePaymentTerms.find((pt: any) => String(pt.terms_indicator) === String(selected));
                                        return sel ? sel.description : (selected as string);
                                    },
                                }}
                            >
                                {visiblePaymentTerms.map((p: any) => (
                                    <MenuItem key={p.terms_indicator} value={String(p.terms_indicator)}>
                                        {p.description}
                                    </MenuItem>
                                ))}
                            </TextField>
                            <TextField
                                select
                                fullWidth
                                label="Price List"
                                value={String(priceList || "")}
                                onChange={(e) => setPriceList(e.target.value)}
                                size="small"
                            >
                                {priceLists.map((pl: any) => (
                                    <MenuItem key={pl.id} value={String(pl.id)}>
                                        {pl.typeName}
                                    </MenuItem>
                                ))}
                            </TextField>
                        </Stack>
                    </Grid>

                    <Grid item xs={12} sm={3}>
                        <TextField
                            label="Invoice Date"
                            type="date"
                            fullWidth
                            size="small"
                            value={invoiceDate}
                            onChange={(e) => handleDateChange(e.target.value)}
                            InputLabelProps={{ shrink: true }}
                            inputProps={{
                                min: selectedFiscalYear ? new Date(selectedFiscalYear.fiscal_year_from).toISOString().split('T')[0] : undefined,
                                max: selectedFiscalYear ? new Date(selectedFiscalYear.fiscal_year_to).toISOString().split('T')[0] : undefined,
                            }}
                            error={!!dateError}
                            helperText={dateError}
                        />
                    </Grid>
                </Grid>
            </Paper>

            {/* Items Table */}
            <Typography variant="subtitle1" sx={{ mb: 2, textAlign: 'center' }}>Sales Invoice Items</Typography>
            <TableContainer component={Paper}>
                <Table>
                    <TableHead sx={{ backgroundColor: "var(--pallet-lighter-blue)" }}>
                        <TableRow>
                            <TableCell>No</TableCell>
                            <TableCell>Item Code</TableCell>
                            <TableCell>Description</TableCell>
                            <TableCell>Quantity</TableCell>
                            <TableCell>Unit</TableCell>
                            <TableCell>{priceColumnLabel}</TableCell>
                            <TableCell>Discount (%)</TableCell>
                            <TableCell>Total</TableCell>
                            <TableCell>Action</TableCell>
                        </TableRow>
                    </TableHead>

                    <TableBody>
                        {rows.map((row, i) => (
                            <TableRow key={row.id}>
                                <TableCell>{i + 1}</TableCell>
                                <TableCell>
                                    <TextField
                                        size="small"
                                        value={row.itemCode}
                                        onChange={(e) => handleChange(row.id, "itemCode", e.target.value)}
                                    />
                                </TableCell>
                                <TableCell>
                                    <TextField
                                        select
                                        size="small"
                                        value={row.description}
                                        onChange={(e) => {
                                            const selected = items.find((item: any) => item.description === e.target.value);
                                            if (selected) {
                                                handleItemChange(row.id, selected);
                                            }
                                        }}
                                    >
                                        {Object.entries(
                                            items.reduce((acc: any, item: any) => {
                                                const category = categories.find((c: any) => c.category_id === item.category_id)?.description || "Uncategorized";
                                                if (!acc[category]) acc[category] = [];
                                                acc[category].push(item);
                                                return acc;
                                            }, {} as Record<string, any[]>)
                                        ).map(([category, catItems]: [string, any[]]) => [
                                            <ListSubheader key={category}>{category}</ListSubheader>,
                                            ...catItems.map((item: any) => (
                                                <MenuItem key={item.stock_id} value={item.description}>
                                                    {item.description}
                                                </MenuItem>
                                            )),
                                        ])}
                                    </TextField>
                                </TableCell>
                                <TableCell>
                                    <TextField
                                        size="small"
                                        type="number"
                                        value={row.quantity}
                                        onChange={(e) => {
                                            // const newValue = Number(e.target.value);
                                            // // Prevent entering quantity greater than available stock
                                            // if (newValue > row.availableQuantity && row.availableQuantity > 0) {
                                            //     // Don't update if it exceeds available quantity
                                            //     return;
                                            // }
                                            // handleChange(row.id, "quantity", newValue);
                                            const inputValue = Number(e.target.value);
                                            const clampedValue = Math.min(inputValue, row.availableQuantity || 0);
                                            handleChange(row.id, "quantity", clampedValue);
                                        }}
                                        inputProps={{ min: 0 }}
                                    />
                                </TableCell>
                                <TableCell>
                                    <TextField size="small" value={row.unit} InputProps={{ readOnly: true }} />
                                </TableCell>
                                <TableCell align="right">
                                    <TextField
                                        size="small"
                                        type="number"
                                        value={priceColumnLabel === "Price before Tax" ? row.priceBeforeTax : row.priceAfterTax}
                                        onChange={(e) => {
                                            if (priceColumnLabel === "Price before Tax") {
                                                handleChange(row.id, "priceBeforeTax", Number(e.target.value));
                                            } else {
                                                handleChange(row.id, "priceAfterTax", Number(e.target.value));
                                            }
                                        }}
                                    />
                                </TableCell>
                                <TableCell>
                                    <TextField
                                        size="small"
                                        type="number"
                                        value={row.discount}
                                        InputProps={{ readOnly: true }}
                                    />
                                </TableCell>
                                <TableCell>{row.total.toFixed(2)}</TableCell>
                                <TableCell>
                                    {i === rows.length - 1 ? (
                                        <Button
                                            size="small"
                                            variant="contained"
                                            startIcon={<AddIcon />}
                                            onClick={handleAddRow}
                                        >
                                            Add
                                        </Button>
                                    ) : (
                                        <Stack direction="row" spacing={1} justifyContent="center">
                                            <Button
                                                variant="outlined"
                                                size="small"
                                                startIcon={<EditIcon />}
                                                onClick={() => {
                                                    // Focus on the first editable field (item code)
                                                    const rowElement = document.querySelector(`[data-row-id="${row.id}"]`);
                                                    if (rowElement) {
                                                        const firstInput = rowElement.querySelector('input') as HTMLInputElement;
                                                        if (firstInput) firstInput.focus();
                                                    }
                                                }}
                                            >
                                                Edit
                                            </Button>
                                            <Button
                                                variant="outlined"
                                                color="error"
                                                size="small"
                                                startIcon={<DeleteIcon />}
                                                onClick={() => handleRemoveRow(row.id)}
                                            >
                                                Delete
                                            </Button>
                                        </Stack>
                                    )}
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>

                    <TableFooter>
                        <TableRow>
                            <TableCell colSpan={7}>Shipping Charge</TableCell>
                            <TableCell>
                                <TextField
                                    size="small"
                                    type="number"
                                    value={shippingCharge}
                                    onChange={(e) => setShippingCharge(Number(e.target.value))}
                                />
                            </TableCell>
                            <TableCell></TableCell>
                        </TableRow>

                        <TableRow>
                            <TableCell colSpan={7} sx={{ fontWeight: 600 }}>Sub-total</TableCell>
                            <TableCell sx={{ fontWeight: 600 }}>{subTotal.toFixed(2)}</TableCell>
                            <TableCell></TableCell>
                        </TableRow>

                        {/* Show tax breakdown */}
                        {taxCalculations.length > 0 && (
                            <>
                                <TableRow>
                                    <TableCell colSpan={9} sx={{ fontWeight: 600, fontStyle: 'italic', color: 'text.secondary' }}>
                                        {selectedPriceList?.taxIncl ? "Taxes Included:" : "Taxes:"}
                                    </TableCell>
                                </TableRow>
                                {taxCalculations.map((tax, idx) => (
                                    <TableRow key={idx}>
                                        <TableCell colSpan={7} sx={{ pl: 4 }}>
                                            {tax.name} ({tax.rate}%)
                                        </TableCell>
                                        <TableCell>{tax.amount.toFixed(2)}</TableCell>
                                        <TableCell></TableCell>
                                    </TableRow>
                                ))}
                            </>
                        )}

                        <TableRow>
                            <TableCell colSpan={7} sx={{ fontWeight: 600 }}>Amount Total</TableCell>
                            <TableCell sx={{ fontWeight: 600 }}>
                                {(subTotal + shippingCharge + (selectedPriceList?.taxIncl ? 0 : totalTaxAmount)).toFixed(2)}
                            </TableCell>
                            <TableCell>
                                <Button variant="contained" size="small">
                                    Update
                                </Button>
                            </TableCell>
                        </TableRow>
                    </TableFooter>
                </Table>
            </TableContainer>

            {/* Cash Payment Section */}
            <Paper sx={{ p: 2, borderRadius: 2 }}>
                <Typography variant="subtitle1" sx={{ mb: 2, textAlign: 'center' }}>
                    {showQuotationDeliveryDetails ? "Quotation Delivery Details" : "Cash Payment"}
                </Typography>
                <Grid container spacing={2}>
                    {showQuotationDeliveryDetails ? (
                        <>
                            <Grid item xs={12} sm={6}>
                                <Stack spacing={2}>
                                    <TextField
                                        select
                                        fullWidth
                                        label="Deliver From Location"
                                        value={String(deliverFrom || "")}
                                        onChange={(e) => setDeliverFrom(e.target.value)}
                                        size="small"
                                    >
                                        {locations.map((loc: any) => (
                                                    <MenuItem key={loc.loc_code} value={String(loc.loc_code)}>
                                                        {loc.location_name}
                                                    </MenuItem>
                                        ))}
                                    </TextField>
                                    <TextField
                                        label="Valid Until"
                                        type="date"
                                        fullWidth
                                        size="small"
                                        value={validUntil}
                                        onChange={(e) => setValidUntil(e.target.value)}
                                        InputLabelProps={{ shrink: true }}
                                    />
                                    <TextField
                                        label="Deliver To"
                                        fullWidth
                                        size="small"
                                        value={deliverTo}
                                        onChange={(e) => setDeliverTo(e.target.value)}
                                    />
                                    <TextField
                                        label="Address"
                                        fullWidth
                                        multiline
                                        rows={2}
                                        size="small"
                                        value={address}
                                        onChange={(e) => setAddress(e.target.value)}
                                    />
                                </Stack>
                            </Grid>
                            <Grid item xs={12} sm={6}>
                                <Stack spacing={2}>
                                    <TextField
                                        label="Contact Phone Number"
                                        fullWidth
                                        size="small"
                                        value={contactPhoneNumber}
                                        onChange={(e) => setContactPhoneNumber(e.target.value)}
                                    />
                                    <TextField
                                        label="Customer Reference"
                                        fullWidth
                                        size="small"
                                        value={customerReference}
                                        onChange={(e) => setCustomerReference(e.target.value)}
                                    />
                                    <TextField
                                        select
                                        fullWidth
                                        label="Shipping Company"
                                        value={String(shippingCompany || "")}
                                        onChange={(e) => setShippingCompany(e.target.value)}
                                        size="small"
                                    >
                                        {shippingCompanies.map((sc: any) => (
                                            <MenuItem key={sc.shipper_id} value={String(sc.shipper_id)}>
                                                {sc.shipper_name}
                                            </MenuItem>
                                        ))}
                                    </TextField>
                                    <TextField
                                        fullWidth
                                        multiline
                                        rows={2}
                                        label="Comments"
                                        value={comments}
                                        onChange={(e) => setComments(e.target.value)}
                                    />
                                </Stack>
                            </Grid>
                        </>
                    ) : (
                        <>
                            <Grid item xs={12} sm={6}>
                                <TextField
                                    select
                                    fullWidth
                                    label="Deliver From Location"
                                    value={String(deliverFrom || "")}
                                    onChange={(e) => setDeliverFrom(e.target.value)}
                                    size="small"
                                >
                                    {locations.map((loc: any) => (
                                        <MenuItem key={loc.loc_code} value={String(loc.loc_code)}>
                                            {loc.location_name}
                                        </MenuItem>
                                    ))}
                                </TextField>
                            </Grid>

                            <Grid item xs={12} sm={6}>
                                <TextField
                                    select
                                    fullWidth
                                    label="Cash Account"
                                    value={String(cashAccount || "")}
                                    onChange={(e) => setCashAccount(e.target.value)}
                                    size="small"
                                >
                                    <MenuItem value="">Select</MenuItem>
                                    {cashBankAccounts.map((acc: any) => (
                                        <MenuItem key={acc.id} value={String(acc.id)}>
                                            {acc.bank_account_name}
                                        </MenuItem>
                                    ))}
                                </TextField>
                            </Grid>

                            <Grid item xs={12}>
                                <TextField
                                    fullWidth
                                    multiline
                                    rows={2}
                                    label="Comments"
                                    value={comments}
                                    onChange={(e) => setComments(e.target.value)}
                                />
                            </Grid>
                        </>
                    )}
                </Grid>

                <Box sx={{ display: "flex", justifyContent: "flex-end", mt: 2, gap: 2 }}>
                    <Button variant="outlined" onClick={() => navigate(-1)}>
                        Cancel Invoice
                    </Button>
                    <Button variant="contained" color="primary" onClick={handlePlaceQuotation} disabled={!!dateError || submitting}>
                        {submitting ? "Saving..." : "Place Invoice"}
                    </Button>
                </Box>
            </Paper>
            <AddedConfirmationModal
                open={open}
                title="Success"
                content="Sales Invoice has been added successfully!"
                addFunc={async () => { }}
                handleClose={() => setOpen(false)}
                onSuccess={() => {
                    // Form was already cleared on successful submission
                    window.history.back();
                }}
            />
        </Stack>
    );
}
