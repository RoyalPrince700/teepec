import React from 'react'
import { MdCancel } from 'react-icons/md'
import { Link } from 'react-router-dom'

const Cancel = () => {
    return (
        <div  className=' w-full m-2 max-w-md mx-auto flex justify-center flex-col items-center'>
                <MdCancel className='text-red-600' size={120} aria-hidden />
               
                  <p className='text-red-600 font-bold text-xl'
                  >Payment Cancel</p>
                <Link to={"/cart"} className='p-2 px-3 font-semibold
                 text-red-600 rounded border-2 border-red-600 mt-3
                 hover:bg-red-600 hover:text-white '>Go To Cart</Link>
    
               </div>
      )
}

export default Cancel
