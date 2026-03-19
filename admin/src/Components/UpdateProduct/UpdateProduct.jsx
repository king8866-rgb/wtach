import React, { useState, useEffect } from "react";
import "./UpdateProduct.css";
import upload_area from "../Assets/upload_area.svg";
import { useParams, useNavigate } from "react-router-dom";

const UpdateProduct = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [image, setImage] = useState(false);
    const [productDetails, setProductDetails] = useState({
        id: id,
        name: "",
        image: "",
        category: "Amoled",
        new_price: "",
        old_price: ""
    });

    useEffect(() => {
        fetch('http://localhost:4000/allproducts')
            .then((res) => res.json())
            .then((data) => {
                const product = data.find((item) => item.id === Number(id));
                if (product) {
                    setProductDetails(product);
                }
            });
    }, [id]);

    const updateHandler = async () => {
        let product = { ...productDetails };
        let dataObj;

        if (image) {
            let formData = new FormData();
            formData.append('product', image);

            await fetch('http://localhost:4000/upload', {
                method: 'POST',
                headers: {
                    Accept: 'application/json',
                },
                body: formData,
            })
                .then((resp) => resp.json())
                .then((data) => { dataObj = data });

            if (dataObj.success) {
                product.image = dataObj.image_url;
            }
        }

        await fetch('http://localhost:4000/updateproduct', {
            method: 'POST',
            headers: {
                Accept: 'application/json',
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(product),
        })
            .then((resp) => resp.json())
            .then((data) => {
                if (data.success) {
                    alert("Product Updated Successfully");
                    navigate('/listproduct');
                } else {
                    alert("Failed to update product");
                }
            });
    }

    const changeHandler = (e) => {
        setProductDetails({ ...productDetails, [e.target.name]: e.target.value });
    }

    const imageHandler = (e) => {
        setImage(e.target.files[0]);
    }

    return (
        <div className="updateproduct">
            <div className="updateproduct-itemfield">
                <p>Product title</p>
                <input type="text" name="name" value={productDetails.name} onChange={changeHandler} placeholder="Type here" />
            </div>
            <div className="updateproduct-price">
                <div className="updateproduct-itemfield">
                    <p>Price</p>
                    <input type="text" name="old_price" value={productDetails.old_price} onChange={changeHandler} placeholder="Type here" />
                </div>
                <div className="updateproduct-itemfield">
                    <p>Offer Price</p>
                    <input type="text" name="new_price" value={productDetails.new_price} onChange={changeHandler} placeholder="Type here" />
                </div>
            </div>
            <div className="updateproduct-itemfield">
                <p>Product category</p>
                <select value={productDetails.category} name="category" className="update-product-selector" onChange={changeHandler}>
                    <option value="Amoled">Amoled</option>
                    <option value="smartwatch">smartwatch</option>
                    <option value="dial">dial</option>
                </select>
            </div>
            <div className="updateproduct-itemfield">
                <p>Product Image</p>
                <label htmlFor="file-input">
                    <img className="updateproduct-thumbnail-img" src={image ? URL.createObjectURL(image) : productDetails.image || upload_area} alt="" />
                </label>
                <input onChange={imageHandler} type="file" name="image" id="file-input" hidden />
            </div>
            <button className="updateproduct-btn" onClick={updateHandler}>UPDATE</button>
        </div>
    );
};

export default UpdateProduct;